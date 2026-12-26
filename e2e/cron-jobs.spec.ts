import { addRun, setPlan } from "./database";
import { test, expect, signIn } from "./fixtures";
import { loginToken } from "./mock-apis";
import { CRON_URL } from "./urls";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";
// Never resolves (RFC 2606), so a call to it fails the same way everywhere.
const UNREACHABLE = "https://restpad-e2e.invalid/ping";

let token: string;

/** Sends one request to the Cron Jobs service, as the app would. */
const cron = async (method: string, path: string, body?: unknown) => {
  const res = await fetch(`${CRON_URL}/api/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const createJob = async (changes: object = {}) => {
  const { status, body } = await cron("POST", "jobs", {
    name: "Keep awake",
    url: UNREACHABLE,
    schedule: "0 * * * *",
    timezone: "UTC",
    ...changes,
  });
  if (status !== 201) throw new Error(`Creating answered ${status}: ${body.message}`);
  return body.data as { id: string; name: string };
};

test.beforeEach(async ({ page, supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  token = await loginToken(EMAIL, PASSWORD);
  await signIn(page, EMAIL, PASSWORD);
});

test("an empty list explains Cron Jobs and links to the form", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Cron Jobs" }).click();
  await expect(page).toHaveURL("/app/cron-jobs");
  await expect(page.getByText("You don't have any Cron Jobs yet.")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "New Cron Job" }).click();
  await expect(page).toHaveURL("/app/cron-jobs/new");
  // Pages below it belong to Cron Jobs too.
  await expect(nav.getByRole("link", { name: "Cron Jobs" })).toHaveAttribute(
    "aria-current",
    "page"
  );
});

test("creates a Cron Job from a preset, within the plan's limit", async ({ page }) => {
  await page.goto("/app/cron-jobs/new");
  await expect(page.getByText("On the Free plan a Cron Job runs at most once every 15 minutes.")).toBeVisible();
  // More often than Free allows.
  await expect(page.getByRole("button", { name: "Every minute" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Every 5 minutes" })).toBeDisabled();
  // The most frequent one allowed is picked to start with.
  await expect(page.getByRole("button", { name: "Every 15 minutes" })).toHaveAttribute("aria-pressed", "true");

  await page.getByLabel("Name").fill("Nightly report");
  await page.getByLabel("URL").fill("https://example.com/report");
  await page.getByRole("button", { name: "Every day at 9:00" }).click();
  await expect(page.getByLabel("Cron expression")).toHaveValue("0 9 * * *");
  await page.getByLabel("Time zone").selectOption("Asia/Kolkata");
  await expect(page.getByText("At 09:00 (Asia/Kolkata)")).toBeVisible();
  await expect(page.getByText(/^Next runs, in your time: /)).toBeVisible();

  await page.getByRole("button", { name: "Create Cron Job" }).click();
  await expect(page.getByRole("heading", { name: "Nightly report" })).toBeVisible();
  await expect(page).toHaveURL(/\/app\/cron-jobs\/[0-9a-z]{10}$/);
  await expect(page.getByText("0 9 * * * · Asia/Kolkata")).toBeVisible();
  // The next run, in the browser's zone and in the job's.
  await expect(page.getByText(/^Your time\. In Asia\/Kolkata: .* 09:00$/)).toBeVisible();
  await expect(page.getByText("No runs yet.")).toBeVisible();

  const { body } = await cron("GET", "jobs");
  expect(body.data).toEqual([
    expect.objectContaining({
      name: "Nightly report",
      url: "https://example.com/report",
      method: "GET",
      schedule: "0 9 * * *",
      timezone: "Asia/Kolkata",
      enabled: true,
    }),
  ]);
});

test("shows the service's reasons for refusing a job", async ({ page }) => {
  await page.goto("/app/cron-jobs/new");
  await page.getByLabel("Name").fill("Sneaky");
  await page.getByLabel("URL").fill("http://localhost:8080/admin");
  await page.getByRole("button", { name: "Create Cron Job" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("A Cron Job can only call public addresses on the internet.");

  await page.getByLabel("URL").fill("https://example.com/");
  await page.getByLabel("Cron expression").fill("*/5 * * * *");
  await page.getByRole("button", { name: "Create Cron Job" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "On your plan a Cron Job can run at most once every 15 minutes."
  );

  // The preview says what's wrong before saving.
  await page.getByLabel("Cron expression").fill("every day");
  await expect(page.locator("p.text-red-700")).not.toBeEmpty();
  await expect(page.getByText(/^Next runs/)).toHaveCount(0);
  expect((await cron("GET", "jobs")).body.data).toEqual([]);
});

test("sends a body and headers for methods that take one", async ({ page }) => {
  await page.goto("/app/cron-jobs/new");
  await page.getByLabel("Name").fill("Webhook");
  await expect(page.getByLabel("Body")).toHaveCount(0);
  await page.getByLabel("Method").selectOption("POST");
  await page.getByLabel("URL").fill("https://example.com/hook");
  await page.getByLabel("Body").fill('{"ping": true}');
  await page.getByRole("button", { name: "Add header" }).click();
  await page.getByLabel("Header 1 name").fill("Content-Type");
  await page.getByLabel("Header 1 value").fill("application/json");
  await page.getByRole("button", { name: "Add header" }).click();
  await page.getByLabel("Header 2 name").fill("X-Unused");
  await page.getByRole("button", { name: "Remove header 2" }).click();
  await page.getByRole("button", { name: "Create Cron Job" }).click();
  await expect(page.getByText("Headers: Content-Type")).toBeVisible();

  const [job] = (await cron("GET", "jobs")).body.data;
  expect(job).toMatchObject({
    method: "POST",
    body: '{"ping": true}',
    headers: { "Content-Type": "application/json" },
  });
});

test("lists jobs with their last run, and stops at the plan's limit", async ({ page }) => {
  const report = await createJob({ name: "Report" });
  await createJob({ name: "Paused one", enabled: false });
  addRun(report.id, { minutesAgo: 5, statusCode: 503, error: "The answer was 503." });

  await page.goto("/app/cron-jobs");
  const rows = page.getByRole("row");
  await expect(rows).toHaveCount(3);
  const reportRow = rows.filter({ hasText: "Report" });
  await expect(reportRow).toContainText("Failed");
  await expect(reportRow).toContainText("5 minutes ago");
  await expect(reportRow).toContainText("Every hour");
  await expect(rows.filter({ hasText: "Paused one" })).toContainText("Paused");
  await expect(page.getByRole("progressbar", { name: "Cron Jobs used" })).toHaveAttribute("aria-valuenow", "2");
  await expect(page.getByText("2 of 3")).toBeVisible();

  await createJob({ name: "Third" });
  await page.reload();
  await expect(page.getByText("Your plan allows 3. Delete one to add another.")).toBeVisible();
  await expect(page.getByRole("link", { name: "New Cron Job" })).toHaveCount(0);
  await page.goto("/app/cron-jobs/new");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Your plan allows 3 Cron Jobs, and you have 3.");
});

test("a bigger plan allows more often and more jobs", async ({ page }) => {
  setPlan(token, "PREMIUM");
  await page.goto("/app/cron-jobs/new");
  await expect(page.getByText("On the Premium plan a Cron Job runs at most once every minute.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Every minute" })).toHaveAttribute("aria-pressed", "true");
});

test("runs a job by hand and shows the history", async ({ page }) => {
  const job = await createJob();
  addRun(job.id, { minutesAgo: 90, statusCode: 200, response: '{"ok":true}', lateBy: 10 });

  await page.goto(`/app/cron-jobs/${job.id}`);
  await expect(page.getByText("Succeeded").first()).toBeVisible();
  await page.getByText("On schedule, late").click();
  await expect(page.getByText('{"ok":true}')).toBeVisible();
  await expect(page.getByText(/It ran late/)).toBeVisible();

  await page.getByRole("button", { name: "Run now" }).click();
  // The host can't be found, which is a failed run with the reason.
  await expect(page.getByText(/Keep awake failed: .*restpad-e2e\.invalid/)).toBeVisible({ timeout: 15_000 });
  const runs = page.locator("details");
  await expect(runs).toHaveCount(2);
  await expect(runs.first()).toContainText("Failed");
  await expect(runs.first()).toContainText("Run by hand");

  // Once a minute.
  await page.getByRole("button", { name: "Run now" }).click();
  await expect(page.getByText(/can be run by hand once a minute/)).toBeVisible();
  await expect(runs).toHaveCount(2);
});

test("pauses, edits and deletes a job", async ({ page }) => {
  const job = await createJob();
  await page.goto(`/app/cron-jobs/${job.id}`);

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Keep awake is paused.")).toBeVisible();
  await expect(page.getByText("None while paused")).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByText("Keep awake runs on schedule again.")).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Keep awake");
  await expect(page.getByRole("button", { name: "Every hour" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Name").fill("Keep awake please");
  await page.getByRole("button", { name: "Every 15 minutes" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Keep awake please" })).toBeVisible();
  await expect(page.getByText("*/15 * * * * · UTC")).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL("/app/cron-jobs");
  await expect(page.getByText("You don't have any Cron Jobs yet.")).toBeVisible();
});

test("someone else's job isn't there, and a missing one says so", async ({ page, supabase }) => {
  const job = await createJob();
  await supabase.createAccount("grace@example.com", PASSWORD);
  token = await loginToken("grace@example.com", PASSWORD);
  expect((await cron("GET", `jobs/${job.id}`)).status).toBe(404);
  await page.goto("/app/cron-jobs/zzzzzzzzzz");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("There is no Cron Job with this id.");
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
});
