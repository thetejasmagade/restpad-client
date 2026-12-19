import type { Page } from "@playwright/test";
import { chooseType, generate } from "./api-builder";
import { test, expect, signIn } from "./fixtures";
import { call, createMockApi, loginToken, MOCK_APIS } from "./mock-apis";
import { SERVICE_URL } from "./urls";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";

/** One Mock API on the Mock APIs page. */
const card = (page: Page, name: string) =>
  page.getByRole("article", { name, exact: true });

let token: string;

test.beforeEach(async ({ page, supabase }) => {
  await supabase.createAccount(EMAIL, PASSWORD);
  token = await loginToken(EMAIL, PASSWORD);
  await signIn(page, EMAIL, PASSWORD);
});

test("an owner with no Mock APIs is sent to the API Builder", async ({
  page,
}) => {
  await page.goto("/app/mock-apis");
  await expect(page.getByText("You don't have any Mock APIs yet.")).toBeVisible();
  await page
    .getByRole("link", { name: "Generate one in the API Builder" })
    .click();
  await expect(page).toHaveURL("/app/mock-apis/new");
});

test("lists the owner's Mock APIs, newest first", async ({ page }) => {
  await createMockApi(token, { name: "Older" });
  const newer = await createMockApi(token, {
    name: "Newer",
    allowed_domains: ["example.com", "localhost:3000"],
  });

  await page.goto("/app/mock-apis");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("article").first()).toHaveAccessibleName("Newer");
  const details = card(page, "Newer");
  for (const text of [
    `${SERVICE_URL}/${newer.id}/data`,
    newer.api_key,
    "first_name",
    "age",
    "is_admin",
    "example.com, localhost:3000",
  ]) {
    await expect(details.getByText(text, { exact: true })).toBeVisible();
  }
});

test("shows how to call each Mock API", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const open = await createMockApi(token, { name: "Open" });
  await createMockApi(token, {
    name: "Restricted",
    allowed_domains: ["example.com"],
  });
  await page.goto("/app/mock-apis");
  for (const name of ["Open", "Restricted"]) {
    await card(page, name).getByText("Endpoints and sample request").click();
  }

  const endpoints = card(page, "Open").getByRole("listitem");
  await expect(endpoints).toHaveCount(8);
  await expect(endpoints.first()).toContainText(`GET /${open.id}/data`);
  // Real examples of paging and filtering, from this Mock API's columns.
  await expect(endpoints.nth(1)).toContainText(`GET /${open.id}/data?_page=1&_limit=10`);
  await expect(endpoints.nth(2)).toContainText(`GET /${open.id}/data?is_admin=true`);
  const note = /This only works from/;
  await expect(card(page, "Open").getByText(note)).toBeHidden();
  await expect(card(page, "Restricted").getByText(note)).toHaveText(
    "This only works from example.com."
  );

  await card(page, "Open")
    .getByRole("button", { name: "Copy sample request" })
    .click();
  await expect(
    card(page, "Open").getByRole("status").filter({ hasText: "copied." })
  ).toBeAttached();
  // Each sample runs as it is.
  const run = async (choice: string) => {
    // People click the pill, which is the radio's label.
    await card(page, "Open").locator("label", { hasText: choice }).click();
    await expect(card(page, "Open").getByRole("radio", { name: choice })).toBeChecked();
    await card(page, "Open")
      .getByRole("button", { name: "Copy sample request" })
      .click();
    const logged = page.waitForEvent("console");
    await page.evaluate(await page.evaluate(() => navigator.clipboard.readText()));
    return (await logged).args()[0].jsonValue();
  };
  expect(await run("All records")).toHaveLength(3);
  const sample = card(page, "Open").getByLabel("JavaScript sample request");
  expect(await run("One page")).toHaveLength(3);
  await expect(sample).toContainText("?_page=1&_limit=10");
  await expect(card(page, "Open")).toContainText("The first 10 records.");
  const admins = await run("Filtered");
  await expect(sample).toContainText("?is_admin=true");
  expect(admins).toEqual([expect.objectContaining({ first_name: "Ada", is_admin: true })]);
});

test("cards side by side are as tall as each other", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await createMockApi(token, { name: "Short", columns: [{ title: "Name", type: "string" }], records: [] });
  await createMockApi(token, {
    name: "Tall",
    columns: Array.from({ length: 12 }, (_, i) => ({ title: `Column ${i + 1}`, type: "string" })),
    records: [],
  });
  await page.goto("/app/mock-apis");
  const short = await card(page, "Short").boundingBox();
  const tall = await card(page, "Tall").boundingBox();
  expect(short!.y).toBe(tall!.y);
  expect(short!.height).toBe(tall!.height);
  // The way to its endpoints stays at the bottom of each.
  for (const name of ["Short", "Tall"]) {
    const box = (await card(page, name).boundingBox())!;
    const summary = (await card(page, name).getByText("Endpoints and sample request").boundingBox())!;
    expect(box.y + box.height - (summary.y + summary.height)).toBeLessThan(20);
  }
});

test("a failed list can be loaded again", async ({ page }) => {
  await createMockApi(token);
  await page.route(SERVICE_URL + MOCK_APIS, (route) =>
    route.fulfill({
      status: 500,
      json: { status: "error", message: "The service is resting." },
    })
  );
  await page.goto("/app/mock-apis");
  await expect(page.getByText("The service is resting.")).toBeVisible();
  await expect(page.getByText("You don't have any Mock APIs yet.")).toBeHidden();

  await page.unroute(SERVICE_URL + MOCK_APIS);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(card(page, "People")).toBeVisible();
});

test("edits the name and Allowed Domains", async ({ page }) => {
  const { id, api_key } = await createMockApi(token);
  await page.goto("/app/mock-apis");
  await card(page, "People").getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Edit People");
  await expect(dialog.getByLabel("Name")).toHaveValue("People");
  await expect(dialog.getByLabel("Allowed Domains")).toHaveValue("*");

  await dialog.getByLabel("Name").fill("Staff");
  await dialog.getByLabel("Allowed Domains").fill("*.example.com");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    "\"*.example.com\" isn't a valid Allowed Domain."
  );

  await dialog.getByLabel("Allowed Domains").fill("https://Example.com/");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Staff updated.")).toBeVisible();
  // As the service saved it.
  await expect(
    card(page, "Staff").getByText("example.com", { exact: true })
  ).toBeVisible();
  await expect(
    card(page, "Staff").getByRole("button", { name: "Edit" })
  ).toBeFocused();

  const from = async (origin: string) =>
    (await call("GET", `/${id}/data`, { key: api_key, origin })).status;
  expect(await from("https://example.com")).toBe(200);
  expect(await from("https://elsewhere.com")).toBe(403);
  await page.reload();
  await expect(card(page, "Staff")).toBeVisible();
});

test("editing from a stale tab keeps changes made elsewhere", async ({
  page,
}) => {
  const { id } = await createMockApi(token);
  const saved = async () => {
    const { body } = await call("GET", `${MOCK_APIS}/${id}`, { token });
    return [body.data.name, body.data.allowed_domains];
  };
  const changeElsewhere = (body: object) =>
    call("PATCH", `${MOCK_APIS}/${id}`, { token, body });
  const dialog = page.getByRole("dialog");
  await page.goto("/app/mock-apis");

  await card(page, "People").getByRole("button", { name: "Edit" }).click();
  await changeElsewhere({ allowed_domains: ["example.com"] });
  await dialog.getByLabel("Name").fill("Staff");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  expect(await saved()).toEqual(["Staff", ["example.com"]]);
  await expect(
    card(page, "Staff").getByText("example.com", { exact: true })
  ).toBeVisible();

  await changeElsewhere({ name: "Team" });
  await card(page, "Staff").getByRole("button", { name: "Edit" }).click();
  await dialog.getByLabel("Allowed Domains").fill("localhost:3000");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  expect(await saved()).toEqual(["Team", ["localhost:3000"]]);
  await expect(card(page, "Team")).toBeVisible();
});

test("regenerates the API Key, but only once confirmed", async ({ page }) => {
  const { id, api_key } = await createMockApi(token);
  const statusWith = async (key: string) =>
    (await call("GET", `/${id}/data`, { key })).status;
  await page.goto("/app/mock-apis");
  const people = card(page, "People");
  const dialog = page.getByRole("alertdialog");

  await people.getByRole("button", { name: "Regenerate key" }).click();
  await expect(dialog).toHaveAccessibleDescription(
    /current key stops working immediately/
  );
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  expect(await statusWith(api_key)).toBe(200);

  await people.getByRole("button", { name: "Regenerate key" }).click();
  await dialog.getByRole("button", { name: "Regenerate key" }).click();
  await expect(dialog).toBeHidden();
  await expect(people.getByText(api_key, { exact: true })).toBeHidden();
  expect(await statusWith(api_key)).toBe(401);
  const { body } = await call("GET", `${MOCK_APIS}/${id}`, { token });
  await expect(
    people.getByText(body.data.api_key, { exact: true })
  ).toBeVisible();
  expect(await statusWith(body.data.api_key)).toBe(200);
});

test("deletes a Mock API, but only once confirmed", async ({ page }) => {
  const { id, api_key } = await createMockApi(token);
  await createMockApi(token, { name: "Other" });
  const status = async () =>
    (await call("GET", `/${id}/data`, { key: api_key })).status;
  await page.goto("/app/mock-apis");
  const dialog = page.getByRole("alertdialog");

  await card(page, "People").getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toHaveAccessibleName("Delete People?");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  expect(await status()).toBe(200);

  await card(page, "People").getByRole("button", { name: "Delete" }).click();
  await page.route(`${SERVICE_URL}${MOCK_APIS}/${id}`, (route) => route.abort(), {
    times: 1,
  });
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Couldn't reach the server. Please try again."
  );
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(card(page, "People")).toBeHidden();
  await expect(page.getByText("People deleted.")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Your Mock APIs" })
  ).toBeFocused();
  expect(await status()).toBe(404);

  // The page still works after its popup went away with the card.
  await card(page, "Other").getByRole("button", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("You don't have any Mock APIs yet.")).toBeVisible();
});

test("another owner can't see or change them", async ({
  page,
  supabase,
  newDevice,
}) => {
  const { id, api_key } = await createMockApi(token);
  await supabase.createAccount("grace@example.com", PASSWORD);
  const grace = await loginToken("grace@example.com", PASSWORD);
  await createMockApi(grace, { name: "Grace's own" });

  const gracesPage = await newDevice();
  await signIn(gracesPage, "grace@example.com", PASSWORD);
  await gracesPage.goto("/app/mock-apis");
  await expect(card(gracesPage, "Grace's own")).toBeVisible();
  await expect(gracesPage.getByRole("article")).toHaveCount(1);

  for (const [method, path] of [
    ["GET", ""],
    ["PATCH", ""],
    ["POST", "/regenerate-key"],
    ["DELETE", ""],
  ]) {
    const body = method === "PATCH" ? { name: "Taken" } : undefined;
    const refused = await call(method, `${MOCK_APIS}/${id}${path}`, {
      token: grace,
      body,
    });
    expect(refused.status).toBe(404);
  }
  await page.goto("/app/mock-apis");
  await expect(
    card(page, "People").getByText(api_key, { exact: true })
  ).toBeVisible();
});

test("a signed-out visitor is sent to sign in", async ({ newDevice }) => {
  const page = await newDevice();
  for (const path of ["/app/mock-apis", "/app/mock-apis/new"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/auth");
  }
});

test("an action after the session has ended leads to signing in", async ({
  page,
  context,
}) => {
  await createMockApi(token);
  const edit = async () => {
    await card(page, "People").getByRole("button", { name: "Edit" }).click();
    await page.getByRole("button", { name: "Save" }).click();
  };
  const confirm = async (action: string) => {
    await card(page, "People").getByRole("button", { name: action }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: action })
      .click();
  };
  const generateOne = async () => {
    await chooseType(page, 1, "String");
    await generate(page);
    await page.getByRole("dialog").getByLabel("Name").fill("Late");
    await page
      .getByRole("button", { name: "Generate", exact: true })
      .click();
  };

  for (const [path, ready, act] of [
    ["/app/mock-apis", card(page, "People"), edit],
    ["/app/mock-apis", card(page, "People"), () => confirm("Regenerate key")],
    ["/app/mock-apis", card(page, "People"), () => confirm("Delete")],
    ["/app/mock-apis/new", page.getByRole("table"), generateOne],
  ] as const) {
    await page.goto(path);
    await expect(ready).toBeVisible();
    await context.clearCookies();
    await act();
    await expect(page).toHaveURL("/auth");
    await signIn(page, EMAIL, PASSWORD);
  }
  expect((await call("GET", MOCK_APIS, { token })).body.data).toHaveLength(1);
});
