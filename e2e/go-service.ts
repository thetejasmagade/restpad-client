import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DATABASE_ENV, removeDatabase, startDatabase } from "./database";
import { SERVICE_URL } from "./urls";

/** Signs the fake Supabase's login tokens, and lets the service verify them. */
export const JWT_SECRET = "e2e-jwt-secret-used-only-by-the-browser-tests";

const SOURCE_DIR = path.resolve(__dirname, "../../restpad-service");
const { host, port } = new URL(SERVICE_URL);
// The same path every run, because Windows Firewall asks about each new program.
// It holds no .env, which the service would otherwise load.
const RUN_DIR = path.join(tmpdir(), `restpad-e2e-${port}`);
const BINARY = path.join(RUN_DIR, "restpad-service.exe");

const hasExited = (service: ChildProcess) =>
  service.exitCode !== null || service.signalCode !== null;

const waitUntilReady = async (service: ChildProcess) => {
  const deadline = Date.now() + 30_000;
  for (;;) {
    if (hasExited(service)) throw new Error("The Go service stopped early.");
    try {
      // Any answer will do. There is no health route.
      await fetch(SERVICE_URL);
      return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
};

/** Runs the real Go service on a throwaway database for the whole suite. */
export default async function startGoService() {
  let service: ChildProcess | undefined;

  const stop = async () => {
    if (service && !hasExited(service)) {
      const exited = once(service, "exit");
      service.kill();
      await exited;
    }
    removeDatabase();
    // Windows can keep the program locked for a moment after it exits.
    rmSync(RUN_DIR, { recursive: true, force: true, maxRetries: 10 });
  };

  try {
    rmSync(RUN_DIR, { recursive: true, force: true });
    mkdirSync(RUN_DIR, { recursive: true });
    execFileSync("go", ["build", "-o", BINARY, "."], {
      cwd: SOURCE_DIR,
      stdio: "pipe",
    });
    await startDatabase(path.join(SOURCE_DIR, "db"));

    service = spawn(BINARY, {
      cwd: RUN_DIR,
      // Only these, so nothing from the developer's shell gets in.
      env: {
        ...DATABASE_ENV,
        PORT: port,
        SUPABASE_JWT_SECRET: JWT_SECRET,
        // The service refuses Host headers it doesn't know.
        RENDER_EXTERNAL_HOSTNAME: host,
        GIN_MODE: "release",
        // Unused by the service. Next's types require it in every environment.
        NODE_ENV: "test",
        // Windows programs can't open sockets without it.
        SystemRoot: process.env.SystemRoot,
      },
      // Errors are shown. The log of every request isn't.
      stdio: ["ignore", "ignore", "inherit"],
    });
    await waitUntilReady(service);
  } catch (error) {
    await stop();
    throw error;
  }
  return stop;
}
