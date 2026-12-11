import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Page } from "@playwright/test";
import { test as base, expect } from "./fixtures";
import { call, createMockApi, loginToken } from "./mock-apis";
import { SERVICE_URL } from "./urls";

const PASSWORD = "old-password-1";

/** The port of a website that isn't the app. It's empty on every path. */
const test = base.extend<{ sitePort: number; sitePage: Page }>({
  sitePort: async ({}, use) => {
    const site = createServer((_req, res) => {
      res.setHeader("Content-Type", "text/html");
      res.end("<!doctype html><title>A caller's website</title>");
    });
    await new Promise<void>((resolve) => site.listen(0, "127.0.0.1", resolve));
    await use((site.address() as AddressInfo).port);
    site.closeAllConnections();
    site.close();
  },

  // Not the usual `page`: while requests are being routed, Playwright answers
  // preflight requests itself, so the service's own answers go untested. This
  // one only watches for outside requests.
  sitePage: async ({ browser, sitePort }, use) => {
    const context = await browser.newContext();
    const outside: string[] = [];
    const known = [
      SERVICE_URL,
      `http://localhost:${sitePort}`,
      `http://127.0.0.1:${sitePort}`,
    ];
    context.on("request", (request) => {
      if (!known.includes(new URL(request.url()).origin)) {
        outside.push(request.url());
      }
    });
    await use(await context.newPage());
    await context.close();
    expect(outside).toEqual([]);
  },
});

let token: string;

test.beforeEach(async ({ supabase }) => {
  await supabase.createAccount("ada@example.com", PASSWORD);
  token = await loginToken("ada@example.com", PASSWORD);
});

const refused = (status: number, message: RegExp) => ({
  status,
  body: { status: "error", message: expect.stringMatching(message) },
});

test("a missing or wrong key is refused, wherever it is sent", async () => {
  const api = await createMockApi(token);
  const path = `/${api.id}/data`;
  expect(await call("GET", path)).toEqual(refused(401, /x-api-key/));
  expect(await call("GET", `${path}?x-api-key=${api.api_key}`)).toEqual(
    refused(401, /x-api-key/)
  );
  expect(await call("GET", path, { token })).toEqual(
    refused(401, /x-api-key/)
  );
  for (const key of ["wrong", api.api_key.toUpperCase(), `${api.api_key}0`]) {
    expect(await call("GET", path, { key })).toEqual(refused(401, /API Key/));
  }
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const { status } = await call(method, method === "POST" ? path : `${path}/1`);
    expect(status, method).toBe(401);
  }
});

test("an unknown Mock API answers 404 before anything else is checked", async () => {
  for (const id of ["0".repeat(32), "123", "%00", "%ff"]) {
    expect(await call("GET", `/${id}/data`)).toEqual(refused(404, /Mock API/));
  }
});

test("an address or method that doesn't exist answers 404", async () => {
  const api = await createMockApi(token);
  const path = `/${api.id}/data`;
  for (const [method, unmatched] of [
    ["GET", "/"],
    ["GET", "/nothing-here"],
    ["GET", `${path}/1/more`],
    ["DELETE", path],
    ["POST", `${path}/1`],
    ["PUT", "/app/api/v1/mock-apis"],
    ["GET", "/app/api/v1/nothing-here"],
  ]) {
    expect(
      await call(method, unmatched, { key: api.api_key, token }),
      `${method} ${unmatched}`
    ).toEqual(refused(404, /address/));
  }
});

test("the key is checked before the domain", async () => {
  const api = await createMockApi(token, { allowed_domains: ["example.com"] });
  const path = `/${api.id}/data`;
  const origin = "https://evil.example";
  expect((await call("GET", path, { origin, key: "wrong" })).status).toBe(401);
  expect((await call("GET", path, { origin, key: api.api_key })).status).toBe(
    403
  );
});

test("with *, any website and any program is accepted", async () => {
  const api = await createMockApi(token, {
    allowed_domains: ["example.com", "*"],
  });
  for (const origin of [undefined, "https://anything.example:99", "null"]) {
    const { status } = await call("GET", `/${api.id}/data`, {
      key: api.api_key,
      origin,
    });
    expect(status, origin).toBe(200);
  }
});

test("with specific domains, only those are accepted", async () => {
  const api = await createMockApi(token, {
    allowed_domains: ["https://Example.com/", "localhost:3000"],
  });
  const status = async (origin?: string) =>
    (await call("GET", `/${api.id}/data`, { key: api.api_key, origin })).status;

  for (const origin of [
    "https://example.com",
    "http://example.com",
    "https://EXAMPLE.com",
    "http://localhost:3000",
  ]) {
    expect(await status(origin), origin).toBe(200);
  }
  for (const origin of [
    undefined,
    "null",
    "https://www.example.com",
    "https://example.com:8443",
    "https://example.com.evil.example",
    "https://evil-example.com",
    "http://localhost",
    "http://localhost:3001",
    "ftp://example.com",
    "example.com",
  ]) {
    expect(await status(origin), origin).toBe(403);
  }
});

test("changed Allowed Domains apply to the next request", async () => {
  const api = await createMockApi(token, { allowed_domains: ["a.example"] });
  const status = async (origin: string) =>
    (await call("GET", `/${api.id}/data`, { key: api.api_key, origin })).status;
  expect(await status("https://b.example")).toBe(403);
  await call("PATCH", `/app/api/v1/mock-apis/${api.id}`, {
    token,
    body: { allowed_domains: ["b.example"] },
  });
  expect(await status("https://a.example")).toBe(403);
  expect(await status("https://b.example")).toBe(200);
});

test.describe("from a page on another origin", () => {
  /** Calls the service with the page's own fetch, under the browser's rules. */
  const fetchIn = (
    page: Page,
    path: string,
    options: { method?: string; key?: string; body?: object } = {}
  ) =>
    page.evaluate(
      async ({ url, method, key, body }) => {
        const headers: Record<string, string> = {};
        if (key) headers["x-api-key"] = key;
        if (body) headers["Content-Type"] = "application/json";
        const res = await fetch(url, {
          method,
          headers,
          body: body && JSON.stringify(body),
        });
        return { status: res.status, body: await res.json() };
      },
      { url: SERVICE_URL + path, ...options }
    );

  test("an Allowed Domain can use every method", async ({
    sitePage,
    sitePort,
  }) => {
    const api = await createMockApi(token, {
      allowed_domains: [`localhost:${sitePort}`],
    });
    const key = api.api_key;
    const path = `/${api.id}/data`;
    await sitePage.goto(`http://localhost:${sitePort}`);

    const created = await fetchIn(sitePage, path, {
      method: "POST",
      key,
      body: { age: 1 },
    });
    expect(created.status).toBe(201);
    const one = `${path}/${created.body.data.id}`;
    for (const [method, body] of [
      ["PUT", { age: 2 }],
      ["PATCH", { age: 3 }],
      ["GET", undefined],
      ["DELETE", undefined],
    ] as const) {
      const { status } = await fetchIn(sitePage, one, { method, key, body });
      expect(status, method).toBe(200);
    }
    const { body } = await fetchIn(sitePage, path, { key });
    expect(body.data).toHaveLength(api.record_count);
  });

  test("the page can read why it was refused", async ({
    sitePage,
    sitePort,
  }) => {
    const api = await createMockApi(token, {
      allowed_domains: [`localhost:${sitePort}`],
    });
    const key = api.api_key;
    const path = `/${api.id}/data`;

    await sitePage.goto(`http://localhost:${sitePort}`);
    expect(await fetchIn(sitePage, path)).toEqual(refused(401, /x-api-key/));
    expect(await fetchIn(sitePage, path, { key: "wrong" })).toEqual(
      refused(401, /API Key/)
    );
    expect(await fetchIn(sitePage, `${path}/99`, { key })).toEqual(
      refused(404, /Record/)
    );
    expect(
      await fetchIn(sitePage, path, { method: "POST", key, body: { age: "" } })
    ).toEqual(refused(400, /age/));
    expect(
      await fetchIn(sitePage, path, {
        method: "POST",
        key,
        body: { first_name: "x".repeat(200_000) },
      })
    ).toEqual(refused(413, /100 KB/));
    expect(await fetchIn(sitePage, `/${"0".repeat(32)}/data`, { key })).toEqual(
      refused(404, /Mock API/)
    );

    // The same website under another name is another domain.
    await sitePage.goto(`http://127.0.0.1:${sitePort}`);
    expect(await fetchIn(sitePage, path, { key })).toEqual(
      refused(403, /domain/)
    );
  });
});
