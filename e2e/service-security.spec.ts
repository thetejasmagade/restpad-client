import { createHmac, randomUUID } from "node:crypto";
import { readUsers } from "./database";
import { test, expect } from "./fixtures";
import { JWT_SECRET } from "./go-service";
import { call, createMockApi, loginToken, MOCK_APIS } from "./mock-apis";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";
const ADD_USER = "/app/api/v1/user/add-user";

const inAnHour = () => Math.floor(Date.now() / 1000) + 3600;

const signToken = (claims: object, secret = JWT_SECRET) => {
  const unsigned = [{ alg: "HS256", typ: "JWT" }, claims]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
    .join(".");
  const signature = createHmac("sha256", secret).update(unsigned);
  return `${unsigned}.${signature.digest("base64url")}`;
};

test("SQL sent by a caller is only ever data", async ({ supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  const token = await loginToken(EMAIL, PASSWORD);
  const api = await createMockApi(token);
  const other = await createMockApi(token);
  const data = `/${api.id}/data`;
  const send = (method: string, path: string, body?: unknown) =>
    call(method, path, { key: api.api_key, body });
  const before = (await send("GET", data)).body.data;

  const attacks = [
    "1 OR 1=1",
    "1; DROP TABLE mock_api_records; --",
    "1'; DELETE FROM mock_apis; --",
    "' OR '1'='1",
    "1 UNION SELECT api_key, columns FROM mock_apis",
    `first_name" = 'Ada' OR "first_name`,
    `{"age": 36}`,
    "$1",
  ];
  for (const attack of attacks) {
    const encoded = encodeURIComponent(attack);

    for (const method of ["GET", "PUT", "PATCH", "DELETE"]) {
      const body = /P/.test(method) ? { age: 0 } : undefined;
      const { status } = await send(method, `${data}/${encoded}`, body);
      expect(status, `${method} record ${attack}`).toBe(404);
    }

    const asName = await send("GET", `${data}?${encoded}=1`);
    expect(asName.status, `filter name ${attack}`).toBe(400);
    const asText = await send("GET", `${data}?first_name=${encoded}`);
    expect(asText, `filter value ${attack}`).toEqual({
      status: 200,
      body: { status: "success", data: [] },
    });
    const asNumber = await send("GET", `${data}?age=${encoded}`);
    expect(asNumber.status, `number filter ${attack}`).toBe(400);
    const asPage = await send("GET", `${data}?_page=1&_limit=${encoded}`);
    expect(asPage.status, `limit ${attack}`).toBe(400);

    for (const [method, path] of [
      ["POST", data],
      ["PUT", `${data}/1`],
      ["PATCH", `${data}/1`],
    ]) {
      const { status } = await send(method, path, { [attack]: 1 });
      expect(status, `${method} key ${attack}`).toBe(400);
    }
  }
  expect((await send("GET", data)).body.data).toEqual(before);

  // As a column's value, SQL is saved like any other text.
  for (const attack of attacks) {
    const created = await send("POST", data, { first_name: attack });
    expect(created.body.data.first_name).toBe(attack);
    const path = `${data}/${created.body.data.id}`;
    for (const method of ["PUT", "PATCH"]) {
      const { body } = await send(method, path, { first_name: `${attack}!` });
      expect(body.data.first_name).toBe(`${attack}!`);
    }
    await send("DELETE", path);
  }
  expect((await send("GET", data)).body.data).toEqual(before);
  expect(
    (await call("GET", MOCK_APIS, { token })).body.data
  ).toEqual([other, api]);
});

test("a token is refused unless it belongs to someone signed in", async () => {
  const signedIn = {
    sub: randomUUID(),
    email: EMAIL,
    role: "authenticated",
    exp: inAnHour(),
  };
  // What makes the refusals below mean something.
  const status = async (token: string) =>
    (await call("GET", MOCK_APIS, { token })).status;
  expect(await status(signToken(signedIn))).toBe(200);

  const { sub, ...noSubject } = signedIn;
  const refused = {
    // Supabase's public anon key looks like this.
    "anon key": signToken({ role: "anon", iss: "supabase", exp: inAnHour() }),
    "anon role": signToken({ ...signedIn, role: "anon" }),
    "no subject": signToken(noSubject),
    expired: signToken({ ...signedIn, exp: inAnHour() - 7200 }),
    "another secret": signToken(signedIn, "another-secret"),
  };
  for (const [what, token] of Object.entries(refused)) {
    for (const [method, path] of [
      ["GET", MOCK_APIS],
      ["POST", ADD_USER],
    ]) {
      const body = method === "POST" ? { full_name: "Ada" } : undefined;
      expect(await call(method, path, { token, body }), what).toEqual({
        status: 401,
        body: { status: "error", message: expect.any(String) },
      });
    }
  }
  expect(readUsers()).toEqual([]);
});

test("add-user trusts the token, not the body", async () => {
  const sub = randomUUID();
  const claims = { sub, email: EMAIL, role: "authenticated", exp: inAnHour() };
  const { status } = await call("POST", ADD_USER, {
    token: signToken(claims),
    body: {
      user_id: randomUUID(),
      email: "someone-else@example.com",
      full_name: "Ada'); DROP TABLE users; --",
      plan: "PRO",
    },
  });
  expect(status).toBe(201);
  // The only test that reads a table, because no response shows these values.
  expect(readUsers()).toEqual([
    expect.objectContaining({
      user_id: sub,
      email: EMAIL,
      full_name: "Ada'); DROP TABLE users; --",
      plan: "FREE",
    }),
  ]);
});

test("add-user answers the same for someone already registered", async () => {
  const token = signToken({
    sub: randomUUID(),
    email: EMAIL,
    role: "authenticated",
    exp: inAnHour(),
  });
  const register = (full_name: string) =>
    call("POST", ADD_USER, { token, body: { full_name } });
  const first = await register("Ada");
  expect(first.status).toBe(201);
  const saved = readUsers();

  expect(await register("Someone Else")).toEqual(first);
  expect(readUsers()).toEqual(saved);
});
