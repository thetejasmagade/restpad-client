// A local stand-in for the parts of the Supabase HTTP API that the login
// and Password Reset pages use. State lives in memory. Tests control it through /__test__/*.
import { createServer } from "node:http";
import { createHmac, randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT ?? 3101);
// The Go service verifies login tokens with the same secret.
const JWT_SECRET = process.env.SUPABASE_JWT_SECRET;
const API_VERSION = "2024-01-01";
const SESSION_SECONDS = 3600;

let state;
const reset = () => {
  state = {
    accounts: [], // { id, email, password, firstLogin }
    links: new Map(), // token hash -> { email, expired, spent }
    inbox: [], // { email, path }
    sessions: new Map(), // session id -> account id
    failures: {}, // endpoint -> a Failure, see fixtures.ts
    unexpected: [], // requests this fake has no answer for
  };
};
reset();

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.body = { code, message, ...extra };
  }
}

const findAccount = (email) => state.accounts.find((a) => a.email === email);

const issueLink = (email, expired = false) => {
  const tokenHash = randomUUID();
  state.links.set(tokenHash, { email, expired, spent: false });
  return `/reset-password?token_hash=${tokenHash}`;
};

const toUser = (account) => ({
  id: account.id,
  aud: "authenticated",
  role: "authenticated",
  email: account.email,
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {
    email: account.email,
    email_verified: true,
    display_name: account.displayName ?? "Test User",
    plan: "FREE",
    first_login: account.firstLogin,
  },
  created_at: "2024-01-01T00:00:00Z",
});

const base64url = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

const startSession = (account) => {
  const sessionId = randomUUID();
  state.sessions.set(sessionId, account.id);
  const { id, ...claims } = toUser(account);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const unsigned = [
    base64url({ alg: "HS256", typ: "JWT" }),
    base64url({ ...claims, sub: id, exp: expiresAt, session_id: sessionId }),
  ].join(".");
  const signature = createHmac("sha256", JWT_SECRET)
    .update(unsigned)
    .digest("base64url");
  return {
    access_token: `${unsigned}.${signature}`,
    token_type: "bearer",
    expires_in: SESSION_SECONDS,
    expires_at: expiresAt,
    refresh_token: randomUUID(),
    user: toUser(account),
  };
};

const requireSession = (req) => {
  const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
  let sessionId;
  try {
    const payload = Buffer.from(token.split(".")[1], "base64url").toString();
    sessionId = JSON.parse(payload).session_id;
  } catch {
    throw new ApiError(403, "bad_jwt", "invalid JWT");
  }
  const accountId = state.sessions.get(sessionId);
  if (!accountId) {
    throw new ApiError(
      403,
      "session_not_found",
      "Session from session_id claim in JWT does not exist"
    );
  }
  return { sessionId, account: state.accounts.find((a) => a.id === accountId) };
};

const recover = (_req, { email }) => {
  // Like Supabase, answers the same whether or not the account exists.
  if (findAccount(email)) state.inbox.push({ email, path: issueLink(email) });
  return {};
};

const verify = (_req, { token_hash, type }) => {
  const link = state.links.get(token_hash);
  if (type !== "recovery" || !link || link.expired || link.spent) {
    throw new ApiError(
      403,
      "otp_expired",
      "Email link is invalid or has expired"
    );
  }
  link.spent = true;
  return startSession(findAccount(link.email));
};

const signIn = (_req, { email, password }) => {
  const account = findAccount(email);
  if (!account || account.password !== password) {
    throw new ApiError(400, "invalid_credentials", "Invalid login credentials");
  }
  return startSession(account);
};

const getUser = (req) => toUser(requireSession(req).account);

const updateUser = (req, { password, data }) => {
  const { account } = requireSession(req);
  if (data && "first_login" in data) account.firstLogin = data.first_login;
  if (data && "display_name" in data) account.displayName = data.display_name;
  if (password === undefined) return toUser(account);
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) {
    throw new ApiError(
      422,
      "weak_password",
      "Password should contain letters and digits.",
      { weak_password: { reasons: ["characters"] } }
    );
  }
  if (password === account.password) {
    throw new ApiError(
      422,
      "same_password",
      "New password should be different from the old password."
    );
  }
  account.password = password;
  return toUser(account);
};

const signOutHere = (req) => {
  state.sessions.delete(requireSession(req).sessionId);
};

const signOutEverywhere = (req) => {
  const { account } = requireSession(req);
  for (const [id, accountId] of state.sessions) {
    if (accountId === account.id) state.sessions.delete(id);
  }
};

const signOutOthers = (req) => {
  const { sessionId, account } = requireSession(req);
  for (const [id, accountId] of state.sessions) {
    if (accountId === account.id && id !== sessionId) state.sessions.delete(id);
  }
};

// The names are what tests pass to failOn().
const endpoints = {
  "POST /auth/v1/recover": ["recover", recover],
  "POST /auth/v1/verify": ["verify", verify],
  "POST /auth/v1/token?grant_type=password": ["signIn", signIn],
  "GET /auth/v1/user": ["getUser", getUser],
  "PUT /auth/v1/user": ["updateUser", updateUser],
  "POST /auth/v1/logout?scope=others": ["signOutOthers", signOutOthers],
  "POST /auth/v1/logout?scope=global": ["signOutEverywhere", signOutEverywhere],
  "POST /auth/v1/logout?scope=local": ["signOutHere", signOutHere],
  "GET /rest/v1/Quotes?select=*": [
    "quotes",
    () => [{ id: 1, quote: "A quote from the fake." }],
  ],
};

const controls = {
  "GET /__test__/health": () => ({ ok: true }),
  "POST /__test__/reset": () => reset(),
  "POST /__test__/accounts": (_req, { email, password, firstLogin = false }) => {
    state.accounts.push({ id: randomUUID(), email, password, firstLogin });
  },
  "POST /__test__/links": (_req, { email, expired }) => ({
    path: issueLink(email, expired),
  }),
  "PUT /__test__/failures": (_req, failures) => {
    state.failures = failures;
  },
  "GET /__test__/inbox": () => state.inbox,
  "GET /__test__/unexpected": () => state.unexpected,
};

const readJson = async (req) => {
  let text = "";
  for await (const chunk of req) text += chunk;
  return text ? JSON.parse(text) : {};
};

const server = createServer(async (req, res) => {
  // The app calls Supabase from another origin.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Expose-Headers", "X-Supabase-Api-Version");
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers":
        req.headers["access-control-request-headers"] ?? "*",
    });
    res.end();
    return;
  }

  const send = (status, body) => {
    // The client only reads error codes from `code` when this header is set.
    res.setHeader("X-Supabase-Api-Version", API_VERSION);
    if (body === undefined) {
      res.writeHead(204).end();
      return;
    }
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };

  const route = `${req.method} ${req.url}`;
  try {
    const body = await readJson(req);
    if (controls[route]) {
      send(200, controls[route](req, body));
      return;
    }
    if (!endpoints[route]) {
      state.unexpected.push(route);
      throw new ApiError(501, "not_faked", `The fake does not handle ${route}`);
    }
    const [name, handler] = endpoints[route];
    const failure = state.failures[name];
    if (failure?.drop) {
      req.socket.destroy();
      return;
    }
    const answer =
      failure && !failure.afterHandling ? undefined : handler(req, body);
    if (failure) {
      throw new ApiError(failure.status, failure.code, failure.message);
    }
    send(200, answer);
  } catch (error) {
    if (error instanceof ApiError) {
      send(error.status, error.body);
      return;
    }
    console.error(route, error);
    send(500, { code: "unexpected_failure", message: String(error) });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Fake Supabase listening on http://127.0.0.1:${PORT}`);
});
