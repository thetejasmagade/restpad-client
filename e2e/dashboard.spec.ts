import { test, expect, signIn } from "./fixtures";
import { createMockApi, loginToken } from "./mock-apis";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";

test.beforeEach(async ({ page, supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  await signIn(page, EMAIL, PASSWORD);
});

test("a new account is shown how to make its first Mock API", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true })
  ).toBeVisible();
  await expect(page.getByText("Hi Test.")).toBeVisible();
  const mockApis = page.getByRole("region", { name: "Your Mock APIs" });
  await expect(mockApis.getByRole("listitem")).toHaveCount(3);
  await expect(
    page.getByRole("progressbar", { name: "Mock APIs used" })
  ).toHaveAttribute("aria-valuenow", "0");
  await mockApis.getByRole("link", { name: "Open the API Builder" }).click();
  await expect(page).toHaveURL("/app/mock-apis/new");
});

test("lists the Mock APIs and how many are left", async ({ page }) => {
  const token = await loginToken(EMAIL, PASSWORD);
  await createMockApi(token, { name: "People" });
  await createMockApi(token, { name: "Orders" });
  await page.reload();

  const mockApis = page.getByRole("region", { name: "Your Mock APIs" });
  await expect(mockApis.getByRole("listitem")).toHaveCount(2);
  await expect(mockApis).toContainText("People");
  await expect(mockApis).toContainText("3 records · 3 columns");
  await expect(page.getByRole("region", { name: "Free plan" })).toContainText(
    "2 of 5"
  );
  await mockApis.getByRole("link", { name: "Manage" }).click();
  await expect(page).toHaveURL("/app/mock-apis");
});

test("the sidebar groups services and marks the current page", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  const services = nav.getByRole("list", { name: "Services" });
  await expect(services.getByRole("listitem")).toHaveText([
    "Mock APIs",
    "Cron Jobs",
    /Object Storage/,
    /Load Balancer/,
  ]);
  // Planned pages are not links yet.
  for (const name of [
    "Object Storage",
    "Load Balancer",
    "Team",
    "Support",
  ]) {
    await expect(nav.getByRole("link", { name })).toHaveCount(0);
    await expect(nav.getByText(name, { exact: true })).toBeVisible();
  }
  const mockApis = nav.getByRole("link", { name: "Mock APIs" });
  await mockApis.click();
  await expect(mockApis).toHaveAttribute("aria-current", "page");
  // The builder belongs to Mock APIs.
  await page.goto("/app/mock-apis/new");
  await expect(mockApis).toHaveAttribute("aria-current", "page");
});

test("All services lists every service and opens the live ones", async ({
  page,
}) => {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "All services" })
    .click();
  await expect(page).toHaveURL("/app/services");
  const list = page.getByRole("main").getByRole("listitem");
  await expect(list).toHaveCount(4);
  await expect(list.filter({ hasText: "Object Storage" })).toContainText(
    "Coming soon"
  );
  await expect(list.filter({ hasText: "Cron Jobs" })).not.toContainText(
    "Coming soon"
  );
  await page.getByRole("link", { name: "Open Mock APIs" }).click();
  await expect(page).toHaveURL("/app/mock-apis");
});

test("the old API Builder address still works", async ({ page }) => {
  await page.goto("/app/api-builder");
  await expect(page).toHaveURL("/app/mock-apis/new");
  await expect(page.getByRole("heading", { name: "API Builder" })).toBeVisible();
});

test("the menu opens and closes on small screens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const open = page.getByRole("button", { name: "Open menu" });
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.click();
  const close = page.getByRole("button", { name: "Close menu" });
  await expect(close).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Mock APIs" })
    .click();
  await expect(page).toHaveURL("/app/mock-apis");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
});
