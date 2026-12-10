import { test, expect, open } from "./fixtures";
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
