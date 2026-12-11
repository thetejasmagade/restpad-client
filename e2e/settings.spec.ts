import type { Page } from "@playwright/test";
import { test, expect, signIn } from "./fixtures";
import { createMockApi, loginToken } from "./mock-apis";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";

const accountMenu = (page: Page) =>
  page.getByRole("button", { name: "Account menu" });
const section = (page: Page, name: string) =>
  page.getByRole("region", { name });

test.beforeEach(async ({ page, supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  await signIn(page, EMAIL, PASSWORD);
});

test.describe("account menu", () => {
  test("shows who is signed in and leads to the settings", async ({ page }) => {
    await expect(accountMenu(page)).toContainText("Test User");
    await accountMenu(page).click();
    await expect(page.getByRole("dialog")).toContainText(EMAIL);
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Profile and settings" })
      .click();
    await expect(page).toHaveURL("/app/settings");
    await expect(
      page.getByRole("heading", { name: "Profile and settings" })
    ).toBeVisible();
  });

  test("signs out only when asked", async ({ page }) => {
    await accountMenu(page).click();
    await expect(page).toHaveURL("/app");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/auth");
    await page.goto("/app");
    await expect(page).toHaveURL("/auth");
  });

  test("the sidebar links to the settings", async ({ page }) => {
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Settings", exact: true })
      .click();
    await expect(page).toHaveURL("/app/settings");
  });
});

test.describe("settings page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/app/settings");
  });

  test("saves a new name", async ({ page }) => {
    const profile = section(page, "Profile");
    const name = profile.getByLabel("Full name");
    await expect(name).toHaveValue("Test User");
    await expect(profile.getByLabel("Email")).toHaveValue(EMAIL);
    const save = profile.getByRole("button", { name: "Save profile" });
    await expect(save).toBeDisabled();

    await name.fill("   ");
    await save.click();
    await expect(profile.getByRole("alert")).toHaveText("Enter your name.");

    await name.fill("  Ada Lovelace ");
    await save.click();
    await expect(profile.getByRole("status")).toHaveText("Profile saved.");
    await expect(name).toHaveValue("Ada Lovelace");
    await expect(accountMenu(page)).toContainText("Ada Lovelace");

    await page.reload();
    await expect(accountMenu(page)).toContainText("Ada Lovelace");
  });

  test("shows how many Mock APIs are used", async ({ page }) => {
    const token = await loginToken(EMAIL, PASSWORD);
    await createMockApi(token, { name: "One" });
    await createMockApi(token, { name: "Two" });
    await page.reload();
    const plan = section(page, "Plan and usage");
    await expect(plan).toContainText("Free");
    await expect(plan).toContainText("2 of 5");
    await expect(
      plan.getByRole("progressbar", { name: "Mock APIs used" })
    ).toHaveAttribute("aria-valuenow", "2");
  });

  test("changes the password after checking the current one", async ({
    page,
    browser,
  }) => {
    // Another device, which the change signs out.
    const other = await browser.newPage();
    await signIn(other, EMAIL, PASSWORD);

    const password = section(page, "Password");
    const change = password.getByRole("button", { name: "Change password" });
    const alert = password.getByRole("alert");

    await password.getByLabel("Current password").fill("wrong-password-1");
    await password.getByLabel("New password", { exact: true }).fill("short");
    await change.click();
    await expect(alert).toHaveText(
      "The new password must be at least 8 characters."
    );

    await password.getByLabel("New password", { exact: true }).fill("new-password-2");
    await password.getByLabel("Confirm new password").fill("new-password-3");
    await change.click();
    await expect(alert).toHaveText("The new passwords do not match.");

    await password.getByLabel("Confirm new password").fill("new-password-2");
    await change.click();
    await expect(alert).toHaveText("Your current password is not right.");
    // A wrong guess leaves this device signed in.
    await page.reload();
    await expect(page).toHaveURL("/app/settings");

    await password.getByLabel("Current password").fill(PASSWORD);
    await password.getByLabel("New password", { exact: true }).fill("new-password-2");
    await password.getByLabel("Confirm new password").fill("new-password-2");
    await change.click();
    await expect(password.getByRole("status")).toHaveText(
      "Password changed. Your other devices were signed out."
    );
    await expect(password.getByLabel("Current password")).toHaveValue("");

    await page.reload();
    await expect(page).toHaveURL("/app/settings");
    await other.goto("/app");
    await expect(other).toHaveURL("/auth");
    await other.close();

    await expect(loginToken(EMAIL, PASSWORD)).rejects.toThrow();
    await loginToken(EMAIL, "new-password-2");
  });

  test("signs out everywhere", async ({ page, browser }) => {
    const other = await browser.newPage();
    await signIn(other, EMAIL, PASSWORD);

    await section(page, "Sessions")
      .getByRole("button", { name: "Sign out everywhere" })
      .click();
    await expect(page).toHaveURL("/auth");
    await other.goto("/app");
    await expect(other).toHaveURL("/auth");
    await other.close();
  });
});

test("only the content scrolls, never the window", async ({ page }) => {
  // Short enough that every page's content overflows.
  await page.setViewportSize({ width: 1440, height: 500 });
  for (const path of [
    "/app",
    "/app/services",
    "/app/mock-apis",
    "/app/mock-apis/new",
    "/app/settings",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const pageHeight = await page.evaluate(
      () => document.documentElement.scrollHeight
    );
    expect(pageHeight, path).toBe(500);
  }
});
