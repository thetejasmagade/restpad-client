import { test, expect, open } from "./fixtures";
import { call, loginToken } from "./mock-apis";
import { SERVICE_URL } from "./urls";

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

  expect(await (await registered).json()).toMatchObject({ rows_affected: 1 });
  await expect(page).toHaveURL("/app");
  await expect(
    page.getByRole("heading", { name: "Hello From App" })
  ).toBeVisible();
});

test("the app opens when registering the user fails", async ({
  page,
  supabase,
}) => {
  await supabase.createAccount(EMAIL, PASSWORD, { firstLogin: true });
  // Already registered, so the service refuses to do it again.
  const registered = await call("POST", "/app/api/v1/user/add-user", {
    token: await loginToken(EMAIL, PASSWORD),
    body: { full_name: "Grace" },
  });
  expect(registered.status).toBe(201);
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
    page.getByRole("heading", { name: "Hello From App" })
  ).toBeVisible();
});
