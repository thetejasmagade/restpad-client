import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

const EMAIL = "ada@example.com";
const OLD_PASSWORD = "old-password-1";
const NEW_PASSWORD = "new-password-2";
const UNREACHABLE = "Couldn't reach the server. Please try again.";

/** Opens a page and waits for React, which ignores anything typed before it. */
const open = async (page: Page, path: string) => {
  await page.goto(path);
  await page.waitForFunction(() => {
    const link = document.querySelector("main a");
    return (
      !!link && Object.keys(link).some((key) => key.startsWith("__reactProps"))
    );
  });
};

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

const toast = (page: Page, text = "") =>
  page.locator("[data-sonner-toast]").filter({ hasText: text });

const requestLink = async (page: Page, email: string) => {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
};

const submitPassword = async (
  page: Page,
  password: string,
  confirmation = password
) => {
  await page.getByLabel("New password").fill(password);
  await page.getByLabel("Confirm password").fill(confirmation);
  await page.getByRole("button", { name: "Set new password" }).click();
};

const signIn = async (page: Page, password: string) => {
  await open(page, "/auth");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
};

const expectInApp = async (page: Page) => {
  await expect(page).toHaveURL("/app");
  await expect(heading(page, "Hello From App")).toBeVisible();
};

const expectSignedOut = async (page: Page) => {
  await page.goto("/app");
  await expect(page).toHaveURL("/auth");
  await expect(heading(page, "Sign in")).toBeVisible();
};

const expectLinkNotValid = async (page: Page) => {
  await expect(heading(page, "Link not valid")).toBeVisible();
  await expect(
    page.getByText("This reset link is invalid or has expired.")
  ).toBeVisible();
};

test.beforeEach(({ supabase }) => supabase.createAccount(EMAIL, OLD_PASSWORD));

test.describe("requesting a link", () => {
  test("the sign-in form links to it, the sign-up form doesn't", async ({
    page,
  }) => {
    const link = page.getByRole("link", { name: "Forgot Password?" });
    await open(page, "/auth");
    await expect(link).toBeVisible();

    await page.getByText("Sign Up Now").click();
    await expect(heading(page, "Sign up")).toBeVisible();
    await expect(link).toBeHidden();

    await page.getByText("Log In Now").click();
    await link.click();
    await expect(page).toHaveURL("/forgot-password");
    await expect(heading(page, "Request a reset link")).toBeVisible();
  });

  test("known, unknown and rate-limited emails get the same confirmation", async ({
    page,
    supabase,
  }) => {
    const expectConfirmation = async (email: string) => {
      await open(page, "/forgot-password");
      await requestLink(page, email);
      await expect(heading(page, "Check your email")).toBeVisible();
      await expect(
        page.getByText(
          `If an account exists for ${email}, we've sent a reset link.`,
          { exact: true }
        )
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^Resend in \d+s$/ })
      ).toBeDisabled();
      await expect(toast(page)).toHaveCount(0);
    };

    await expectConfirmation(EMAIL);
    expect(await supabase.emailedLinks(EMAIL)).toHaveLength(1);

    await expectConfirmation("nobody@example.com");
    expect(await supabase.emailedLinks("nobody@example.com")).toHaveLength(0);

    await supabase.failOn("recover", {
      status: 429,
      code: "over_email_send_rate_limit",
      message: "For security purposes, you can only request this after 42 seconds.",
    });
    await expectConfirmation(EMAIL);
    expect(await supabase.emailedLinks(EMAIL)).toHaveLength(1);
  });

  test("the link can be resent after a 60 second countdown", async ({
    page,
    supabase,
  }) => {
    const resend = page.getByRole("button", { name: /^Resend/ });

    await open(page, "/forgot-password");
    await page.clock.install();
    await requestLink(page, EMAIL);
    await expect(resend).toHaveText(/^Resend in (60|5\d)s$/);
    await expect(resend).toBeDisabled();

    // Jumps the clock like a suspended tab, where missed ticks never fire.
    await page.clock.fastForward(45_000);
    await expect(resend).toHaveText(/^Resend in \d+s$/);
    await expect(resend).toBeDisabled();
    await page.clock.fastForward(15_000);
    await expect(resend).toHaveText("Resend");

    await resend.click();
    await expect(resend).toHaveText(/^Resend in \d+s$/);
    await expect(resend).toBeDisabled();
    expect(await supabase.emailedLinks(EMAIL)).toHaveLength(2);
  });

  for (const { name, failure, message } of [
    {
      name: "a server error",
      failure: {
        status: 500,
        code: "unexpected_failure",
        message: "Error sending recovery email",
      },
      message: "Error sending recovery email",
    },
    {
      name: "a network problem",
      failure: { drop: true as const },
      message: UNREACHABLE,
    },
    {
      name: "a gateway timeout",
      failure: {
        status: 504,
        code: "request_timeout",
        message: "Request timed out",
      },
      message: UNREACHABLE,
    },
  ]) {
    test(`${name} is shown and the form can be retried`, async ({
      page,
      supabase,
    }) => {
      await supabase.failOn("recover", failure);
      await open(page, "/forgot-password");
      await requestLink(page, EMAIL);
      await expect(toast(page, message)).toBeVisible();
      await expect(heading(page, "Request a reset link")).toBeVisible();
      await expect(page.getByLabel("Email")).toHaveValue(EMAIL);

      await supabase.stopFailing();
      await page.getByRole("button", { name: "Send reset link" }).click();
      await expect(heading(page, "Check your email")).toBeVisible();
    });
  }
});

test.describe("setting the new password", () => {
  test("a full reset ends in the app and signs out other devices", async ({
    page,
    newDevice,
    supabase,
  }) => {
    const otherDevice = await newDevice();
    await signIn(otherDevice, OLD_PASSWORD);
    await expectInApp(otherDevice);

    await open(page, "/forgot-password");
    await requestLink(page, EMAIL);
    await expect(heading(page, "Check your email")).toBeVisible();
    const [link] = await supabase.emailedLinks(EMAIL);

    // Not the browser that asked for the link.
    const phone = await newDevice();
    await open(phone, link);
    await submitPassword(phone, NEW_PASSWORD);
    await expect(toast(phone, "Password updated.")).toBeVisible();
    await expectInApp(phone);

    await expectSignedOut(otherDevice);
    await signIn(otherDevice, OLD_PASSWORD);
    await expect(
      toast(otherDevice, "Invalid login credentials")
    ).toBeVisible();
    await signIn(otherDevice, NEW_PASSWORD);
    await expectInApp(otherDevice);
  });

  test("opening the link without submitting changes nothing", async ({
    page,
    newDevice,
    supabase,
  }) => {
    const link = await supabase.issueLink(EMAIL);
    await open(page, link);
    await expect(heading(page, "Reset password")).toBeVisible();
    await expectSignedOut(page);

    const later = await newDevice();
    await open(later, link);
    await submitPassword(later, NEW_PASSWORD);
    await expectInApp(later);
  });

  test("mismatched and too-short passwords don't use up the link", async ({
    page,
    newDevice,
    supabase,
  }) => {
    const link = await supabase.issueLink(EMAIL);
    await open(page, link);
    await submitPassword(page, "short-1");
    await expect(
      toast(page, "Password must be at least 8 characters.")
    ).toBeVisible();
    await submitPassword(page, NEW_PASSWORD, "new-password-3");
    await expect(toast(page, "Passwords do not match.")).toBeVisible();
    await expectSignedOut(page);

    // A fresh visit verifies the link again, so this fails if it was spent.
    const later = await newDevice();
    await open(later, link);
    await submitPassword(later, NEW_PASSWORD);
    await expectInApp(later);
  });

  test("a rejected password can be replaced on the same page", async ({
    page,
    supabase,
  }) => {
    await open(page, await supabase.issueLink(EMAIL));
    await submitPassword(page, "only-letters");
    await expect(
      toast(page, "Password should contain letters and digits.")
    ).toBeVisible();
    await submitPassword(page, OLD_PASSWORD);
    await expect(
      toast(page, "New password should be different from the old password.")
    ).toBeVisible();

    await submitPassword(page, NEW_PASSWORD);
    await expectInApp(page);
  });

  test("a network problem while submitting doesn't use up the link", async ({
    page,
    supabase,
  }) => {
    await supabase.failOn("verify", { drop: true });
    await open(page, await supabase.issueLink(EMAIL));
    await submitPassword(page, NEW_PASSWORD);
    await expect(toast(page, UNREACHABLE)).toBeVisible();
    await expect(heading(page, "Reset password")).toBeVisible();

    await supabase.stopFailing();
    await page.getByRole("button", { name: "Set new password" }).click();
    await expectInApp(page);
  });

  test("retrying after a lost response still finishes the reset", async ({
    page,
    newDevice,
    supabase,
  }) => {
    const otherDevice = await newDevice();
    await signIn(otherDevice, OLD_PASSWORD);
    await expectInApp(otherDevice);

    await supabase.failOn("updateUser", {
      status: 504,
      code: "request_timeout",
      message: "Request timed out",
      afterHandling: true,
    });
    await open(page, await supabase.issueLink(EMAIL));
    await submitPassword(page, NEW_PASSWORD);
    await expect(toast(page, UNREACHABLE)).toBeVisible();

    await supabase.stopFailing();
    await page.getByRole("button", { name: "Set new password" }).click();
    await expectInApp(page);
    await expectSignedOut(otherDevice);
  });

  test("failing to sign out other devices only warns", async ({
    page,
    newDevice,
    supabase,
  }) => {
    const otherDevice = await newDevice();
    await signIn(otherDevice, OLD_PASSWORD);
    await expectInApp(otherDevice);

    await supabase.failOn("signOutOthers", {
      status: 500,
      code: "unexpected_failure",
      message: "Error logging out user",
    });
    await open(page, await supabase.issueLink(EMAIL));
    await submitPassword(page, NEW_PASSWORD);
    await expect(
      toast(
        page,
        "Password updated, but your other devices may still be signed in."
      )
    ).toBeVisible();
    await expectInApp(page);

    await otherDevice.reload();
    await expectInApp(otherDevice);
  });
});

test.describe("links that don't work", () => {
  test("an expired link offers a new one", async ({ page, supabase }) => {
    await open(page, await supabase.issueLink(EMAIL, { expired: true }));
    await submitPassword(page, NEW_PASSWORD);
    await expectLinkNotValid(page);

    await page.getByRole("link", { name: "Request a new link" }).click();
    await expect(page).toHaveURL("/forgot-password");
    await expect(heading(page, "Request a reset link")).toBeVisible();
  });

  test("a link that was already used is not valid", async ({
    page,
    newDevice,
    supabase,
  }) => {
    const link = await supabase.issueLink(EMAIL);
    await open(page, link);
    await submitPassword(page, NEW_PASSWORD);
    await expectInApp(page);

    const later = await newDevice();
    await open(later, link);
    await submitPassword(later, "another-password-3");
    await expectLinkNotValid(later);
  });

  test("a missing token is explained straight away", async ({ page }) => {
    await open(page, "/reset-password");
    await expectLinkNotValid(page);
    await expect(
      page.getByRole("link", { name: "Request a new link" })
    ).toBeVisible();
  });
});
