import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { DATABASE_PORT } from "./urls";

// Named after its port, so suites on other ports keep their own database.
const CONTAINER = `restpad-e2e-postgres-${DATABASE_PORT}`;
const USER = "postgres";
const PASSWORD = "postgres";
const NAME = "restpad";

/** What the Go service needs to reach the throwaway database. */
export const DATABASE_ENV = {
  DB_HOST: "127.0.0.1",
  DB_PORT: String(DATABASE_PORT),
  DB_USER: USER,
  DB_PASSWORD: PASSWORD,
  DB_NAME: NAME,
  DB_SSLMODE: "disable",
};

const docker = (args: string[], input?: string) =>
  execFileSync("docker", args, { input, encoding: "utf8", stdio: "pipe" });

const runSql = (sql: string) =>
  docker(
    ["exec", "-i", CONTAINER, "psql", "-q", "-v", "ON_ERROR_STOP=1", "-U", USER, "-d", NAME],
    sql
  );

const waitUntilReady = async () => {
  const deadline = Date.now() + 60_000;
  for (;;) {
    try {
      // Over TCP, because the image first runs a temporary server that only
      // listens on a socket.
      docker(["exec", CONTAINER, "pg_isready", "-h", "127.0.0.1", "-d", NAME]);
      return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
};

/** Runs every script in `scriptsDir`, by name. */
export const runScripts = (scriptsDir: string) => {
  const scripts = readdirSync(scriptsDir).filter((f) => f.endsWith(".sql"));
  for (const script of scripts.sort()) {
    runSql(readFileSync(path.join(scriptsDir, script), "utf8"));
  }
};

/** Starts an empty Postgres and runs every script in `scriptsDir`, by name. */
export const startDatabase = async (scriptsDir: string) => {
  // A run that was killed leaves its container behind.
  removeDatabase();
  docker([
    "run",
    "--detach",
    "--rm",
    ...["--name", CONTAINER],
    ...["--publish", `127.0.0.1:${DATABASE_PORT}:5432`],
    // In memory, so nothing is left on disk.
    ...["--tmpfs", "/var/lib/postgresql/data"],
    ...["--env", `POSTGRES_PASSWORD=${PASSWORD}`],
    ...["--env", `POSTGRES_DB=${NAME}`],
    "postgres:16-alpine",
  ]);
  await waitUntilReady();
  runScripts(scriptsDir);
};

/** Finds the tables itself, so new ones are emptied too. Both services' tables:
 * restpad-service's in public, the Cron Jobs service's in cron. */
export const emptyDatabase = () =>
  runSql(`
    DO $$
    DECLARE
      tables text;
    BEGIN
      SELECT string_agg(format('%I.%I', schemaname, tablename), ', ')
        INTO tables FROM pg_tables WHERE schemaname IN ('public', 'cron');
      IF tables IS NOT NULL THEN
        EXECUTE 'TRUNCATE ' || tables || ' RESTART IDENTITY CASCADE';
      END IF;
    END $$;
  `);

/** Every saved user. Nothing in the app or the service shows them all. */
export const readUsers = (): Record<string, unknown>[] =>
  JSON.parse(
    runSql("COPY (SELECT coalesce(jsonb_agg(u), '[]') FROM users u) TO STDOUT")
  );

export const removeDatabase = () =>
  docker(["rm", "--force", "--volumes", CONTAINER]);

/** Puts someone on a plan, the way a person running RestPad would. Registers
 * them first if they aren't yet. Takes the token the fake Supabase issued. */
export const setPlan = (token: string, plan: "FREE" | "STARTER" | "PREMIUM") => {
  const { sub, email } = JSON.parse(
    Buffer.from(token.split(".")[1], "base64url").toString()
  );
  runSql(`
    INSERT INTO users (user_id, email, full_name, plan)
    VALUES ('${sub}', '${email}', 'Test User', '${plan}')
    ON CONFLICT (user_id) DO UPDATE SET plan = EXCLUDED.plan;
  `);
};

/** Records a finished run of a Cron Job, as if the scheduler had made the
 * call `minutesAgo` minutes ago. The tests can't reach the internet. */
export const addRun = (
  jobId: string,
  run: { minutesAgo: number; statusCode: number | null; error?: string; response?: string; lateBy?: number }
) =>
  runSql(`
    INSERT INTO cron.runs (job_id, trigger, scheduled_for, started_at, finished_at,
                           status_code, ok, duration_ms, error, response)
    VALUES (
      '${jobId}', 'schedule',
      now() - interval '${run.minutesAgo + (run.lateBy ?? 0)} minutes',
      now() - interval '${run.minutesAgo} minutes',
      now() - interval '${run.minutesAgo} minutes' + interval '120 milliseconds',
      ${run.statusCode ?? "NULL"},
      ${run.statusCode !== null && run.statusCode >= 200 && run.statusCode < 300},
      120,
      ${run.error ? `'${run.error.replace(/'/g, "''")}'` : "NULL"},
      ${run.response ? `'${run.response.replace(/'/g, "''")}'` : "NULL"}
    );
  `);
