// The suite uses five ports in a row, starting at E2E_PORT. Not port 3000, so
// the tests can run beside a developer's own server.
const FIRST_PORT = Number(process.env.E2E_PORT || 3100);

export const APP_URL = `http://127.0.0.1:${FIRST_PORT}`;
export const FAKE_SUPABASE_URL = `http://127.0.0.1:${FIRST_PORT + 1}`;
export const SERVICE_URL = `http://127.0.0.1:${FIRST_PORT + 2}`;
export const DATABASE_PORT = FIRST_PORT + 3;
export const CRON_URL = `http://127.0.0.1:${FIRST_PORT + 4}`;
