import { expect, type Page } from "@playwright/test";

/** One column's controls, counted from 1. */
export const column = (page: Page, position: number) => {
  const group = page.getByRole("group", {
    name: `Column ${position}`,
    exact: true,
  });
  return {
    group,
    title: group.getByLabel("Column Title"),
    datatype: group.getByLabel("Datatype"),
    remove: group.getByRole("button", { name: `Remove column ${position}` }),
  };
};

export const chooseType = async (page: Page, position: number, type: string) => {
  await column(page, position).datatype.click();
  await page.getByRole("option", { name: type, exact: true }).click();
  await expect(page.getByRole("option")).toHaveCount(0);
};

export const addColumn = (page: Page) =>
  page.getByRole("button", { name: "Add New Column" }).click();

export const generate = (page: Page) =>
  page.getByRole("button", { name: "Generate API" }).click();

/** The preview's sample values for one column, top to bottom. */
export const previewValues = (page: Page, position: number) =>
  page
    .getByRole("table")
    .locator(`tbody tr td:nth-child(${position + 1})`)
    .allInnerTexts();

/** Opens the API Builder once its sample data library has loaded. It loads
 * after the page (see utils/faker.ts), so samples for a datatype chosen
 * sooner arrive a moment later. The dev server names the chunk after it. */
export const openBuilder = async (page: Page) => {
  const sampleData = page.waitForResponse(/faker/);
  await page.goto("/app/mock-apis/new");
  await expect(page.getByRole("table")).toBeVisible();
  await sampleData;
};
