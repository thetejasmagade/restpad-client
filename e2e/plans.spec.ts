import { randomUUID } from "node:crypto";
import { setPlan } from "./database";
import { test, expect, signIn } from "./fixtures";
import {
  call,
  createMockApi,
  inAnHour,
  loginToken,
  MOCK_APIS,
  PEOPLE,
  signToken,
} from "./mock-apis";

const EMAIL = "ada@example.com";
const PASSWORD = "old-password-1";
const PLAN = "/app/api/v1/user/plan";

const failure = (status: number, message: RegExp) => ({
  status,
  body: { status: "error", message: expect.stringMatching(message) },
});

const columns = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    title: `Column ${i + 1}`,
    type: "string",
  }));

test.describe("the service", () => {
  let token: string;

  test.beforeEach(async ({ supabase }) => {
    await supabase.createAccount(EMAIL, PASSWORD);
    token = await loginToken(EMAIL, PASSWORD);
  });

  test("lists every plan and says which one is yours", async () => {
    const { status, body } = await call("GET", PLAN, { token });
    expect(status).toBe(200);
    // Not registered yet, which means Free.
    expect(body.data.current).toBe("FREE");
    expect(body.data.plans).toEqual([
      { id: "FREE", name: "Free", price_usd: 0, limits: { mock_apis: 5, columns: 20, records: 1000 } },
      { id: "STARTER", name: "Starter", price_usd: 5, limits: { mock_apis: 25, columns: 50, records: 10000 } },
      { id: "PREMIUM", name: "Premium", price_usd: 15, limits: { mock_apis: 100, columns: 100, records: 100000 } },
    ]);

    setPlan(token, "PREMIUM");
    expect((await call("GET", PLAN, { token })).body.data.current).toBe("PREMIUM");
    expect((await call("GET", PLAN)).status).toBe(401);
  });

  test("ignores a plan in the login token", async () => {
    // People can change their own Supabase metadata from the browser.
    const forged = signToken({
      sub: randomUUID(),
      email: "mallory@example.com",
      role: "authenticated",
      exp: inAnHour(),
      user_metadata: { plan: "PREMIUM" },
      app_metadata: { plan: "PREMIUM" },
    });
    expect((await call("GET", PLAN, { token: forged })).body.data.current).toBe("FREE");
    for (let i = 0; i < 5; i++) await createMockApi(forged);
    expect(await call("POST", MOCK_APIS, { token: forged, body: PEOPLE })).toEqual(
      failure(409, /^You already have 5 Mock APIs, the most the Free plan allows/)
    );
  });

  test("Starter allows more of everything", async () => {
    setPlan(token, "STARTER");
    for (let i = 0; i < 6; i++) await createMockApi(token);

    const create = (body: object) =>
      call("POST", MOCK_APIS, { token, body: { ...PEOPLE, ...body } });
    expect((await create({ columns: columns(50), records: [] })).status).toBe(201);
    expect(await create({ columns: columns(51), records: [] })).toEqual(
      failure(400, /^A Mock API on the Starter plan can have at most 50 columns/)
    );
    const records = (count: number) => Array(count).fill({ age: 1 });
    expect((await create({ records: records(1001) })).status).toBe(201);
  });

  test("a smaller plan keeps everything but stops it growing", async () => {
    setPlan(token, "STARTER");
    const big = await createMockApi(token, {
      records: Array(1001).fill({ age: 1 }),
    });
    for (let i = 0; i < 5; i++) await createMockApi(token);
    setPlan(token, "FREE");

    // Nothing is gone.
    const list = await call("GET", MOCK_APIS, { token });
    expect(list.body.data).toHaveLength(6);
    const data = `/${big.id}/data`;
    const records = await call("GET", data, { key: big.api_key });
    expect(records.body.data).toHaveLength(1001);
    // Everything can still change.
    expect(
      (await call("PATCH", `${data}/1001`, { key: big.api_key, body: { age: 2 } })).status
    ).toBe(200);

    // Nothing more can be added.
    expect(await call("POST", MOCK_APIS, { token, body: PEOPLE })).toEqual(
      failure(409, /the most the Free plan allows/)
    );
    expect(await call("POST", data, { key: big.api_key, body: { age: 1 } })).toEqual(
      failure(409, /^A Mock API on the Free plan can hold at most 1,000 records/)
    );
  });
});

test.describe("the app", () => {
  test.beforeEach(async ({ supabase }) => {
    await supabase.createAccount(EMAIL, PASSWORD);
  });

  test("Billing shows each plan and marks yours", async ({ page }) => {
    await signIn(page, EMAIL, PASSWORD);
    await createMockApi(await loginToken(EMAIL, PASSWORD));
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Billing" })
      .click();
    await expect(page).toHaveURL("/app/billing");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Billing");

    const plans = page.getByRole("list", { name: "Plans" }).getByRole("listitem").filter({ has: page.getByRole("heading") });
    await expect(plans).toHaveCount(3);
    const free = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Free" }) });
    const starter = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Starter" }) });
    const premium = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Premium" }) });

    await expect(free).toContainText("Your plan");
    await expect(free).toContainText("$0per month");
    await expect(free).toContainText("5 Mock APIs");
    await expect(free.getByRole("progressbar", { name: "Mock APIs used" })).toHaveAttribute("aria-valuenow", "1");
    await expect(free).toContainText("1 of 5");

    await expect(starter).not.toContainText("Your plan");
    await expect(starter).toContainText("$5per month");
    for (const item of ["25 Mock APIs", "50 columns per Mock API", "10,000 records per Mock API", "Not on sale yet"]) {
      await expect(starter).toContainText(item);
    }
    await expect(premium).toContainText("$15per month");
    await expect(premium).toContainText("100,000 records per Mock API");
  });

  test("another plan shows everywhere, and its limits apply", async ({ page }) => {
    setPlan(await loginToken(EMAIL, PASSWORD), "STARTER");
    await signIn(page, EMAIL, PASSWORD);

    await expect(page.getByRole("button", { name: "Account menu" })).toContainText("Starter plan");
    await expect(page.getByRole("region", { name: "Starter plan" })).toContainText("0 of 25");

    await page.goto("/app/settings");
    const plan = page.getByRole("region", { name: "Plan and usage" });
    await expect(plan).toContainText("Starter");
    await expect(plan).toContainText("50 columns per Mock API");

    await page.goto("/app/billing");
    await expect(
      page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Starter" }) })
    ).toContainText("Your plan");

    // The builder allows the plan's columns, not the Free plan's 20.
    await page.goto("/app/mock-apis/new");
    await expect(page.getByText(/^\d+ of 50$/)).toBeVisible();
  });

  test("search finds Billing", async ({ page }) => {
    await signIn(page, EMAIL, PASSWORD);
    await expect(page.getByRole("button", { name: "Search" })).toBeVisible();
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox").fill("pricing");
    await page.getByRole("option", { name: /Billing/ }).click();
    await expect(page).toHaveURL("/app/billing");
  });
});
