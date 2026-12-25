import {
  test as base,
  expect,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { emptyDatabase } from "./database";
import { APP_URL, CRON_URL, FAKE_SUPABASE_URL, SERVICE_URL } from "./urls";

type Endpoint = "recover" | "verify" | "updateUser" | "signOutOthers";
type Failure =
  | { drop: true }
  | {
      status: number;
      code: string;
      message: string;
      /** The request takes effect, but the caller still gets the error. */
      afterHandling?: boolean;
    };

const control = async (method: string, path: string, body?: unknown) => {
  const res = await fetch(`${FAKE_SUPABASE_URL}/__test__/${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path} answered ${res.status}`);
  return res.status === 204 ? undefined : res.json();
};

const fakeSupabase = {
  reset: (): Promise<void> => control("POST", "reset"),
  /** A first login makes the app register the user with the Go service. */
  createAccount: (
    email: string,
    password: string,
    options: { firstLogin?: boolean } = {}
  ): Promise<void> =>
    control("POST", "accounts", { email, password, ...options }),
  /** Makes a reset link without going through the request page. */
  issueLink: async (
    email: string,
    options: { expired?: boolean } = {}
  ): Promise<string> =>
    (await control("POST", "links", { email, ...options })).path,
  /** The reset links emailed to an address, oldest first. */
  emailedLinks: async (email: string): Promise<string[]> => {
    const inbox: { email: string; path: string }[] = await control(
      "GET",
      "inbox"
    );
    return inbox.filter((mail) => mail.email === email).map((m) => m.path);
  },
  /** Fails every call to one endpoint until stopFailing(). */
  failOn: (endpoint: Endpoint, failure: Failure): Promise<void> =>
    control("PUT", "failures", { [endpoint]: failure }),
  stopFailing: (): Promise<void> => control("PUT", "failures", {}),
  unexpectedRequests: (): Promise<string[]> => control("GET", "unexpected"),
};

const blockOutsideRequests = (context: BrowserContext, blocked: string[]) =>
  context.route(
    (url) =>
      url.protocol.startsWith("http") &&
      ![APP_URL, FAKE_SUPABASE_URL, SERVICE_URL, CRON_URL].includes(url.origin),
    (route) => {
      blocked.push(route.request().url());
      return route.abort();
    }
  );

export const test = base.extend<{
  supabase: typeof fakeSupabase;
  blockedRequests: string[];
  newDevice: () => Promise<Page>;
  emptyTables: void;
}>({
  emptyTables: [
    async ({}, use) => {
      emptyDatabase();
      await use();
    },
    { auto: true },
  ],

  supabase: async ({}, use) => {
    await fakeSupabase.reset();
    await use(fakeSupabase);
  },

  // Fails a test whose pages call anything but the app, the fake and the two
  // services.
  blockedRequests: async ({ supabase }, use) => {
    const blocked: string[] = [];
    await use(blocked);
    expect(blocked).toEqual([]);
    expect(await supabase.unexpectedRequests()).toEqual([]);
  },

  context: async ({ context, blockedRequests }, use) => {
    await blockOutsideRequests(context, blockedRequests);
    await use(context);
  },

  // A separate browser profile, sharing no cookies with `page`.
  newDevice: async ({ browser, blockedRequests }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async () => {
      const context = await browser.newContext({ baseURL: APP_URL });
      contexts.push(context);
      await blockOutsideRequests(context, blockedRequests);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },
});

/** Opens a page and waits for React, which ignores anything typed before it. */
export const open = async (page: Page, path: string) => {
  await page.goto(path);
  await page.waitForFunction(() => {
    const link = document.querySelector("main a");
    return (
      !!link && Object.keys(link).some((key) => key.startsWith("__reactProps"))
    );
  });
};

/** Signs in to an existing account and waits for the app. */
export const signIn = async (page: Page, email: string, password: string) => {
  await open(page, "/auth");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/app");
};

export { expect };
