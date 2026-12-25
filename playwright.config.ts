import { defineConfig, devices } from "@playwright/test";
import { JWT_SECRET } from "./e2e/go-service";
import { APP_URL, CRON_URL, FAKE_SUPABASE_URL, SERVICE_URL } from "./e2e/urls";

export default defineConfig({
  testDir: "./e2e",
  // In order: the Cron Jobs service uses the database the Go service starts.
  globalSetup: ["./e2e/go-service.ts", "./e2e/cron-service.ts", "./e2e/warm-up.ts"],
  // Every test resets the one fake Supabase and database, so they can't overlap.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  // On GitHub a test that passes on its second try is reported as flaky
  // instead of failing the run.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: APP_URL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node e2e/fake-supabase.mjs",
      url: `${FAKE_SUPABASE_URL}/__test__/health`,
      env: {
        PORT: new URL(FAKE_SUPABASE_URL).port,
        SUPABASE_JWT_SECRET: JWT_SECRET,
      },
      reuseExistingServer: false,
    },
    {
      command: `node node_modules/next/dist/bin/next dev -H 127.0.0.1 -p ${
        new URL(APP_URL).port
      }`,
      url: `${APP_URL}/forgot-password`,
      timeout: 180_000,
      reuseExistingServer: false,
      // These override .env, so the tests never reach a real service.
      env: {
        NEXT_PUBLIC_SUPABASE_URL: FAKE_SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "fake-anon-key",
        NEXT_PUBLIC_SERVER_API_URL: `${SERVICE_URL}/app/api/v1/`,
        NEXT_PUBLIC_CRON_API_URL: `${CRON_URL}/api/v1/`,
        // Sharing .next with a developer's server would mix code compiled for
        // the fake with code compiled for the real project.
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
