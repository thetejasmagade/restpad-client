import { test, expect } from "./fixtures";

test("the landing page opens sign-up from its main action", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "One account for your project's backend" })
  ).toBeVisible();

  await page.getByRole("link", { name: "Create a Mock API" }).first().click();
  await expect(page).toHaveURL(/\/auth\?mode=sign-up$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign up" })).toBeVisible();
});

test("signing in from the landing page still opens sign-in", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
});

test("trying a column changes the preview records", async ({ page }) => {
  await page.goto("/");
  // Faker loads once the demo has hydrated; a change before that is reset.
  await page.waitForLoadState("networkidle");
  const preview = page.getByLabel("Preview of the records");
  const records = async () => JSON.parse((await preview.textContent()) ?? "[]");

  await expect.poll(records).toEqual([
    expect.objectContaining({ id: 1, full_name: "Maya Patel", is_admin: false }),
    expect.objectContaining({ id: 2 }),
    expect.objectContaining({ id: 3 }),
  ]);

  await page.getByRole("combobox", { name: "Column 3 Datatype", exact: true }).selectOption("city");
  await expect
    .poll(async () => (await records()).map((r: { is_admin: unknown }) => typeof r.is_admin))
    .toEqual(["string", "string", "string"]);
  await expect(page.getByRole("status").filter({ hasText: "City samples" })).toBeAttached();

  await page.getByRole("textbox", { name: "Column 3", exact: true }).fill("Home City");
  await expect.poll(async () => Object.keys((await records())[0])).toContain("home_city");

  await page.getByRole("textbox", { name: "Column 3", exact: true }).fill("id");
  await expect(page.getByText('Every record already has an "id". Use another title.')).toBeVisible();
});

test("the sample request switches language", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByText("cURL", { exact: true }).click();
  await expect(page.getByLabel("cURL request")).toContainText('-H "x-api-key: YOUR_API_KEY"');
});

test("shows Cron Jobs as live once the app knows the service", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Mock APIs and Cron Jobs · Storage and Load Balancer planned")).toBeVisible();

  const services = page.locator("#services li");
  await expect(services.filter({ hasText: "Cron Jobs" }).getByRole("link", { name: "Live now, start free" })).toBeVisible();
  await expect(services.filter({ hasText: "Object Storage" })).toContainText("Planned");

  const cron = page.getByRole("region", { name: "Call your URLs on a schedule" });
  await expect(cron.getByRole("list", { name: "Example run history" }).getByRole("listitem")).toHaveCount(4);

  const free = page.locator("#plans li").filter({ hasText: "Free" });
  await expect(free).toContainText("Cron Jobs3");
  await expect(free).toContainText("Runs at most every15 minutes");

  await cron.getByRole("link", { name: "Create a Cron Job" }).click();
  await expect(page).toHaveURL(/\/auth\?mode=sign-up$/);
});
