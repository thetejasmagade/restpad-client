import type { Page } from "@playwright/test";
import {
  addColumn,
  chooseType,
  column,
  generate,
  previewValues,
} from "./api-builder";
import { test, expect, signIn } from "./fixtures";
import { call, createMockApi, loginToken, MOCK_APIS } from "./mock-apis";
import { SERVICE_URL } from "./urls";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";

const popup = (page: Page) => page.getByRole("dialog");
const submit = (page: Page) =>
  popup(page).getByRole("button", { name: "Generate", exact: true });

/** The owner's Mock APIs, as the service has them. */
const savedMockApis = async () => {
  const token = await loginToken(EMAIL, PASSWORD);
  return (await call("GET", MOCK_APIS, { token })).body.data;
};

/** Fills the builder with one column of each datatype. */
const fillColumns = async (page: Page) => {
  await column(page, 1).title.fill("First Name");
  await chooseType(page, 1, "String");
  await addColumn(page);
  await column(page, 2).title.fill("Age");
  await chooseType(page, 2, "Number");
  await addColumn(page);
  await column(page, 3).title.fill("isAdmin");
  await chooseType(page, 3, "Boolean");
};

const openPopup = async (page: Page) => {
  await generate(page);
  await expect(popup(page)).toBeVisible();
};

test.beforeEach(async ({ page, supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  await signIn(page, EMAIL, PASSWORD);
  await page.goto("/app/api-builder");
  await expect(page.getByRole("table")).toBeVisible();
});

test("generates a working Mock API from the preview", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await fillColumns(page);
  const preview: string[][] = [];
  for (const position of [1, 2, 3]) {
    preview.push(await previewValues(page, position));
  }
  await openPopup(page);

  await expect(popup(page)).toHaveAccessibleName("Generate your Mock API");
  await expect(popup(page).getByLabel("Allowed Domains")).toHaveValue("*");
  await popup(page).getByLabel("Name").fill("People");
  await submit(page).click();

  await expect(popup(page)).toHaveAccessibleName("People is ready");
  await expect(popup(page)).toBeFocused();
  const [saved] = await savedMockApis();
  expect(saved).toMatchObject({ name: "People", allowed_domains: ["*"] });
  const url = `${SERVICE_URL}/${saved.id}/data`;
  await expect(popup(page).getByText(url, { exact: true })).toBeVisible();
  await expect(
    popup(page).getByText(saved.api_key, { exact: true })
  ).toBeVisible();

  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  const copied = (what: string) =>
    expect(
      popup(page).getByRole("status").filter({ hasText: `${what} copied.` })
    ).toBeAttached();
  await popup(page).getByRole("button", { name: "Copy URL" }).click();
  await copied("URL");
  expect(await clipboard()).toBe(url);
  await popup(page).getByRole("button", { name: "Copy API Key" }).click();
  await copied("API Key");
  expect(await clipboard()).toBe(saved.api_key);

  await expect(popup(page).getByText("This only works from")).toBeHidden();
  for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
    await expect(
      popup(page).getByRole("listitem").filter({ hasText: method }).first()
    ).toBeVisible();
  }

  // The sample request works as it is, and finds the records of the preview.
  await popup(page).getByRole("button", { name: "Copy sample request" }).click();
  await copied("Sample request");
  const logged = page.waitForEvent("console");
  await page.evaluate(await clipboard());
  const records = await (await logged).args()[0].jsonValue();
  expect(records).toHaveLength(20);
  records.forEach((record: Record<string, unknown>, i: number) => {
    expect(record.id).toBe(i + 1);
    expect(typeof record.age).toBe("number");
    expect(typeof record.is_admin).toBe("boolean");
    expect([record.first_name, record.age, record.is_admin].map(String)).toEqual(
      preview.map((values) => values[i])
    );
  });
});

test("the sample request shows why it was refused", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await fillColumns(page);
  await openPopup(page);
  await popup(page).getByLabel("Name").fill("People");
  await popup(page)
    .getByLabel("Allowed Domains")
    .fill("example.com\nlocalhost:3000");
  await submit(page).click();
  await expect(popup(page)).toHaveAccessibleName("People is ready");
  await expect(
    popup(page).getByText("This only works from example.com, localhost:3000.")
  ).toBeVisible();

  await popup(page).getByRole("button", { name: "Copy sample request" }).click();
  await expect(
    popup(page).getByRole("status").filter({ hasText: "copied." })
  ).toBeAttached();
  const sample = await page.evaluate(() => navigator.clipboard.readText());
  // This page isn't on an Allowed Domain. The browser logs the 403 as well.
  const logged = page.waitForEvent("console", (m) => m.type() === "log");
  await page.evaluate(sample);
  expect((await logged).text()).toContain(
    "This Mock API doesn't accept requests from this domain."
  );
});

test("the Allowed Domains apply from the start", async ({ page }) => {
  await fillColumns(page);
  await openPopup(page);
  await popup(page).getByLabel("Name").fill("People");
  await popup(page)
    .getByLabel("Allowed Domains")
    .fill("https://Example.com/\nlocalhost:3000, www.example.com");
  await submit(page).click();
  await expect(popup(page)).toHaveAccessibleName("People is ready");

  const [{ id, api_key, allowed_domains }] = await savedMockApis();
  expect(allowed_domains).toEqual([
    "example.com",
    "localhost:3000",
    "www.example.com",
  ]);
  // What the service saved, not what was typed.
  await expect(popup(page)).toContainText(
    "example.com, localhost:3000, www.example.com"
  );
  const from = async (origin?: string) =>
    (await call("GET", `/${id}/data`, { key: api_key, origin })).status;
  expect(await from("https://example.com")).toBe(200);
  expect(await from("https://elsewhere.com")).toBe(403);
  expect(await from()).toBe(403);
});

test("shows progress and can't be sent twice", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let requests = 0;
  await page.route(SERVICE_URL + MOCK_APIS, async (route) => {
    requests++;
    await held;
    await route.continue();
  });

  await fillColumns(page);
  await openPopup(page);
  await popup(page).getByLabel("Name").fill("People");
  await popup(page).getByLabel("Name").press("Enter");
  const busy = popup(page).getByRole("button", { name: "Generating..." });
  await expect(busy).toBeDisabled();
  await popup(page).getByLabel("Name").press("Enter");
  // Closing now would hide the result.
  await page.keyboard.press("Escape");
  await expect(busy).toBeVisible();

  release();
  await expect(popup(page)).toHaveAccessibleName("People is ready");
  expect(requests).toBe(1);
  expect(await savedMockApis()).toHaveLength(1);
});

test("shows the service's message and keeps everything for a retry", async ({
  page,
}) => {
  await fillColumns(page);
  const names = await previewValues(page, 1);
  const { title } = column(page, 1);
  await openPopup(page);

  await popup(page).getByLabel("Name").fill("   ");
  await submit(page).click();
  await expect(popup(page).getByRole("alert")).toHaveText("Enter a name.");

  await popup(page).getByLabel("Name").fill("People");
  await popup(page).getByLabel("Allowed Domains").fill("example.com/shop");
  await submit(page).click();
  await expect(popup(page).getByRole("alert")).toContainText(
    "\"example.com/shop\" isn't a valid Allowed Domain."
  );

  await page.route(SERVICE_URL + MOCK_APIS, (route) => route.abort(), {
    times: 1,
  });
  await popup(page).getByLabel("Allowed Domains").fill("example.com");
  await submit(page).click();
  await expect(popup(page).getByRole("alert")).toHaveText(
    "Couldn't reach the server. Please try again."
  );
  await expect(popup(page).getByLabel("Name")).toHaveValue("People");

  // Closing the popup keeps the columns too.
  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Generate API" })).toBeFocused();
  await expect(title).toHaveValue("First Name");
  expect(await previewValues(page, 1)).toEqual(names);

  await openPopup(page);
  await popup(page).getByLabel("Name").fill("People");
  await submit(page).click();
  await expect(popup(page)).toHaveAccessibleName("People is ready");
  expect(await savedMockApis()).toHaveLength(1);
});

test("says when the owner already has 5 Mock APIs", async ({ page }) => {
  const token = await loginToken(EMAIL, PASSWORD);
  for (let count = 0; count < 5; count++) await createMockApi(token);

  await fillColumns(page);
  await openPopup(page);
  await popup(page).getByLabel("Name").fill("One too many");
  await submit(page).click();
  await expect(popup(page).getByRole("alert")).toHaveText(
    "You already have 5 Mock APIs, which is the limit. Delete one to make room."
  );
  expect(await savedMockApis()).toHaveLength(5);
});

test("Done closes the popup and leads to the Services page too", async ({
  page,
}) => {
  await fillColumns(page);
  await openPopup(page);
  await popup(page).getByLabel("Name").fill("People");
  await submit(page).click();
  await expect(popup(page)).toHaveAccessibleName("People is ready");
  await expect(popup(page)).toContainText("20 records and 3 columns");

  await popup(page).getByRole("button", { name: "Done" }).click();
  await expect(popup(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Generate API" })).toBeFocused();

  await generate(page);
  await popup(page).getByLabel("Name").fill("People 2");
  await submit(page).click();
  await expect(popup(page)).toHaveAccessibleName("People 2 is ready");
  await popup(page).getByRole("link", { name: "Go to Services" }).click();
  await expect(page).toHaveURL(/\/app\/services$/);
  await expect(page.getByText("People 2", { exact: true })).toBeVisible();
});
