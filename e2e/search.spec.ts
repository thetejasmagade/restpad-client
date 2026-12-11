import type { Page } from "@playwright/test";
import { test, expect, signIn } from "./fixtures";
import { createMockApi, loginToken } from "./mock-apis";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";

const search = (page: Page) => page.getByRole("dialog", { name: "Search" });
const input = (page: Page) => search(page).getByRole("combobox");

/** Ctrl+K, once the app has loaded and listens for it. */
const openSearch = async (page: Page) => {
  await expect(page.getByRole("button", { name: "Search" })).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(input(page)).toBeFocused();
};

test.beforeEach(async ({ page, supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  await signIn(page, EMAIL, PASSWORD);
});

test("the top bar's search box and Ctrl+K both open search", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Search" }).click();
  await expect(input(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search(page)).toBeHidden();

  await openSearch(page);
});

test("finds pages and goes to them", async ({ page }) => {
  await openSearch(page);
  await input(page).fill("password");
  await expect(search(page).getByRole("option")).toHaveText([
    "Profile and settings",
  ]);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/app/settings");
  await expect(search(page)).toBeHidden();

  await openSearch(page);
  await input(page).fill("builder");
  await search(page).getByRole("option", { name: /New Mock API/ }).click();
  await expect(page).toHaveURL("/app/mock-apis/new");
});

test("finds Mock APIs by name, id or column and shows their card", async ({
  page,
}) => {
  const token = await loginToken(EMAIL, PASSWORD);
  await createMockApi(token, { name: "People" });
  const orders = await createMockApi(token, { name: "Orders" });

  await openSearch(page);
  await input(page).fill(orders.id);
  await expect(search(page).getByRole("option")).toHaveText([
    new RegExp(`^Orders.*/${orders.id}/data$`),
  ]);
  await input(page).fill("is_admin");
  await expect(search(page).getByRole("option")).toHaveCount(2);

  await input(page).fill("orders");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/app/mock-apis#mock-api-${orders.id}`);
  await expect(page.getByRole("article", { name: "Orders" })).toBeFocused();

  // Again from the same page.
  await openSearch(page);
  await input(page).fill("people");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("article", { name: "People" })).toBeFocused();
});

test("says when nothing matches, and lists planned services", async ({
  page,
}) => {
  await openSearch(page);
  await input(page).fill("zzz");
  await expect(search(page)).toContainText("Nothing matches that.");
  await input(page).fill("storage");
  await expect(search(page).getByRole("option")).toHaveText([
    /Object Storage.*Coming soon/,
  ]);
});
