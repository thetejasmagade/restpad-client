import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import path from "node:path";
import { DATABASE_ENV, runScripts } from "./database";
import { JWT_SECRET } from "./go-service";
import { CRON_URL } from "./urls";

const SOURCE_DIR = path.resolve(__dirname, "../../restpad-service/cron");
const { port } = new URL(CRON_URL);

/** CRON_PYTHON, the service's own .venv (see its README), or python3 with
 * cron/requirements.txt installed, as on CI. */
const python = () => {
  if (process.env.CRON_PYTHON) return process.env.CRON_PYTHON;
  const venv =
    process.platform === "win32"
      ? path.join(SOURCE_DIR, ".venv", "Scripts", "python.exe")
      : path.join(SOURCE_DIR, ".venv", "bin", "python");
  if (existsSync(venv)) return venv;
  return process.platform === "win32" ? "python" : "python3";
};

const hasExited = (service: ChildProcess) =>
  service.exitCode !== null || service.signalCode !== null;

const waitUntilReady = async (service: ChildProcess) => {
  const deadline = Date.now() + 30_000;
  for (;;) {
    if (hasExited(service)) throw new Error("The Cron Jobs service stopped early.");
    try {
      if ((await fetch(`${CRON_URL}/health`)).ok) return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
};

/** Runs the real Cron Jobs service on the Go service's throwaway database,
 * which go-service.ts starts first. Its scheduler is off, so a test decides
 * when a job runs ("Run now"). */
export default async function startCronService() {
  runScripts(path.join(SOURCE_DIR, "db"));

  const service = spawn(
    python(),
    ["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", port, "--log-level", "warning"],
    {
      cwd: SOURCE_DIR,
      // Only these, so nothing from the developer's shell gets in. A .env in
      // cron/ only fills in what's missing, and these are all set.
      env: {
        DATABASE_URL: `postgresql://${DATABASE_ENV.DB_USER}:${DATABASE_ENV.DB_PASSWORD}@${DATABASE_ENV.DB_HOST}:${DATABASE_ENV.DB_PORT}/${DATABASE_ENV.DB_NAME}?sslmode=disable`,
        SUPABASE_JWT_SECRET: JWT_SECRET,
        CRON_SCHEDULER: "off",
        PATH: process.env.PATH,
        // Unused by the service. Next's types require it in every environment.
        NODE_ENV: "test",
        SystemRoot: process.env.SystemRoot,
      },
      stdio: ["ignore", "ignore", "inherit"],
    }
  );

  const stop = async () => {
    if (!hasExited(service)) {
      const exited = once(service, "exit");
      service.kill();
      await exited;
    }
  };

  try {
    await waitUntilReady(service);
  } catch (error) {
    await stop();
    throw error;
  }
  return stop;
}
