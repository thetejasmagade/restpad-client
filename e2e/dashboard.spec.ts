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
  await expect(page).toHaveURL("/app/api-builder");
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
  await expect(page.getByRole("region", { name: "FREE plan" })).toContainText(
    "2 of 5"
  );
  await mockApis.getByRole("link", { name: "Manage" }).click();
  await expect(page).toHaveURL("/app/services");
});

test("the sidebar marks the current page and planned ones", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  // Planned pages are not links yet.
  for (const name of ["Billing", "Reporting", "Users", "Support"]) {
    await expect(nav.getByRole("link", { name })).toHaveCount(0);
    await expect(nav.getByText(name, { exact: true })).toBeVisible();
  }
  await nav.getByRole("link", { name: "Services" }).click();
  await expect(nav.getByRole("link", { name: "Services" })).toHaveAttribute(
    "aria-current",
    "page"
  );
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
    .getByRole("link", { name: "Services" })
    .click();
  await expect(page).toHaveURL("/app/services");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
});
