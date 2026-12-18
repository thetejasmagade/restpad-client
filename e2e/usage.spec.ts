import { test, expect, signIn } from "./fixtures";
import { call, createMockApi, loginToken, PEOPLE } from "./mock-apis";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";
const USAGE = "/app/api/v1/usage";

test.describe("the service", () => {
  let token: string;

  test.beforeEach(async ({ supabase }) => {
    await supabase.createAccount(EMAIL, PASSWORD);
    token = await loginToken(EMAIL, PASSWORD);
  });

  test("counts calls that pass the checks, and their errors", async ({
    supabase,
  }) => {
    const api = await createMockApi(token);
    const fenced = await createMockApi(token, {
      name: "Fenced",
      allowed_domains: ["example.com"],
    });
    const data = `/${api.id}/data`;
    const key = api.api_key;

    expect((await call("GET", data, { key })).status).toBe(200);
    expect((await call("GET", `${data}/1`, { key })).status).toBe(200);
    expect((await call("POST", data, { key, body: { age: 2 } })).status).toBe(201);
    // Counted, as an error.
    expect((await call("GET", `${data}/999`, { key })).status).toBe(404);
    // Not counted: anyone could send these.
    expect((await call("GET", data, { key: "wrong" })).status).toBe(401);
    expect((await call("GET", data)).status).toBe(401);
    expect(
      (await call("GET", `/${fenced.id}/data`, {
        key: fenced.api_key,
        origin: "https://evil.example",
      })).status
    ).toBe(403);

    const { status, body } = await call("GET", USAGE, { token });
    expect(status).toBe(200);
    const { days, mock_apis } = body.data;
    expect(days).toHaveLength(30);
    expect(days[29]).toEqual({
      day: new Date().toISOString().slice(0, 10),
      calls: 4,
      errors: 1,
    });
    expect(days.slice(0, 29).every((d: { calls: number }) => d.calls === 0)).toBe(true);
    // Most called first.
    expect(mock_apis).toEqual([
      { id: api.id, name: "People", column_count: 3, record_count: 4, calls_today: 4, calls: 4, errors: 1 },
      { id: fenced.id, name: "Fenced", column_count: 3, record_count: 3, calls_today: 0, calls: 0, errors: 0 },
    ]);

    // Only the owner's own.
    await supabase.createAccount("grace@example.com", PASSWORD);
    const grace = await loginToken("grace@example.com", PASSWORD);
    const theirs = (await call("GET", USAGE, { token: grace })).body.data;
    expect(theirs.mock_apis).toEqual([]);
    expect(theirs.days[29].calls).toBe(0);
    expect((await call("GET", USAGE)).status).toBe(401);
  });

  test("a deleted Mock API's calls go with it", async () => {
    const api = await createMockApi(token);
    await call("GET", `/${api.id}/data`, { key: api.api_key });
    await call("DELETE", `/app/api/v1/mock-apis/${api.id}`, { token });
    const { body } = await call("GET", USAGE, { token });
    expect(body.data.mock_apis).toEqual([]);
    expect(body.data.days[29].calls).toBe(0);
  });
});

test.describe("the app", () => {
  test.beforeEach(async ({ page, supabase }) => {
    await supabase.createAccount(EMAIL, PASSWORD);
    await signIn(page, EMAIL, PASSWORD);
  });

  test("shows calls per day and per Mock API", async ({ page }) => {
    const token = await loginToken(EMAIL, PASSWORD);
    const api = await createMockApi(token, { ...PEOPLE, name: "People" });
    await createMockApi(token, { name: "Quiet" });
    for (let i = 0; i < 2; i++) await call("GET", `/${api.id}/data`, { key: api.api_key });
    await call("GET", `/${api.id}/data/999`, { key: api.api_key });

    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Usage" })
      .click();
    await expect(page).toHaveURL("/app/usage");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Usage");
    const stat = (label: string) =>
      page.locator("p", { hasText: new RegExp(`^${label}$`) }).locator("..");
    await expect(stat("Calls today").locator("p").nth(1)).toHaveText("3");
    await expect(stat("Calls in the last 30 days").locator("p").nth(1)).toHaveText("3");
    const errors = stat("Errors in the last 30 days");
    await expect(errors.locator("p").nth(1)).toHaveText("1");
    await expect(errors.locator("p").nth(2)).toHaveText("33% of calls");
    await expect(page.getByRole("progressbar", { name: "Mock APIs used" })).toHaveAttribute("aria-valuenow", "2");

    // The chart reads out each day from the keyboard.
    const chart = page.getByRole("group", { name: /Calls per day/ });
    await chart.focus();
    await expect(chart).toContainText("Today: 3 calls, 1 error");
    await page.keyboard.press("ArrowLeft");
    await expect(chart).toContainText(/: 0 calls, 0 errors/);

    // The same numbers without the chart.
    const daily = page.getByRole("region", { name: "Calls per day" });
    await daily.getByText("Show as a table").click();
    await expect(daily.getByRole("row").nth(1)).toHaveText(/^Today\s*3\s*1$/);
    await expect(daily.getByRole("row")).toHaveCount(31);

    const byApi = page.getByRole("region", { name: "By Mock API" });
    const rows = byApi.getByRole("row");
    await expect(rows.nth(1)).toContainText("People");
    await expect(rows.nth(1)).toContainText(`/${api.id}/data`);
    await expect(rows.nth(1)).toContainText("3 of 1,000");
    await expect(rows.nth(1)).toContainText("3 of 20");
    await expect(rows.nth(2)).toContainText("Quiet");
    await rows.nth(1).getByRole("link", { name: "People" }).click();
    await expect(page).toHaveURL(`/app/mock-apis#mock-api-${api.id}`);
  });

  test("says when there is nothing yet", async ({ page }) => {
    await page.goto("/app/usage");
    await expect(page.getByText("No calls in the last 30 days yet.")).toBeVisible();
    await expect(page.getByText("You have no Mock APIs yet.")).toBeVisible();
    await page.getByRole("link", { name: "New Mock API" }).click();
    await expect(page).toHaveURL("/app/mock-apis/new");
  });

  test("search finds Usage", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Search" })).toBeVisible();
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog", { name: "Search" }).getByRole("combobox").fill("traffic");
    await page.getByRole("option", { name: /Usage/ }).click();
    await expect(page).toHaveURL("/app/usage");
  });
});
