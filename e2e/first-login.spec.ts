import { test, expect, open, signIn } from "./fixtures";
import { call, loginToken } from "./mock-apis";
import { FAKE_SUPABASE_URL, SERVICE_URL } from "./urls";

const EMAIL = "grace@example.com";
const PASSWORD = "first-password-1";

test("a first login registers the user with the service", async ({
  page,
  supabase,
}) => {
  await supabase.createAccount(EMAIL, PASSWORD, { firstLogin: true });
  const registered = page.waitForResponse(
    (res) =>
      res.url() === `${SERVICE_URL}/app/api/v1/user/add-user` &&
      res.status() === 201
  );

  await open(page, "/auth");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await registered;
  await expect(page).toHaveURL("/app");
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true })
  ).toBeVisible();
});

test("the app opens when registering the user fails", async ({
  page,
  supabase,
}) => {
  await supabase.createAccount(EMAIL, PASSWORD, { firstLogin: true });
  await page.route(`${SERVICE_URL}/app/api/v1/user/add-user`, (route) =>
    route.fulfill({
      status: 500,
      json: { status: "error", message: "The service is resting." },
    })
  );
  const refused = page.waitForResponse(
    (res) =>
      res.url() === `${SERVICE_URL}/app/api/v1/user/add-user` && !res.ok()
  );

  await open(page, "/auth");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await refused;
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true })
  ).toBeVisible();
});

test("a first login that was already registered isn't repeated", async ({
  page,
  supabase,
}) => {
  await supabase.createAccount(EMAIL, PASSWORD, { firstLogin: true });
  // As when the app closed before it could note that this had worked.
  await call("POST", "/app/api/v1/user/add-user", {
    token: await loginToken(EMAIL, PASSWORD),
    body: { full_name: "Grace" },
  });
  const noted = page.waitForResponse(
    (res) =>
      res.url() === `${FAKE_SUPABASE_URL}/auth/v1/user` &&
      res.request().method() === "PUT"
  );
  const home = page.getByRole("heading", { name: "Dashboard", exact: true });

  await signIn(page, EMAIL, PASSWORD);
  expect((await noted).status()).toBe(200);
  await expect(home).toBeVisible();

  const repeated: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/add-user")) repeated.push(request.method());
  });
  await page.reload();
  await expect(home).toBeVisible();
  expect(repeated).toEqual([]);
});
