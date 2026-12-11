import type { MockApi } from "@/components/types";
import { test, expect } from "./fixtures";
import { call, createMockApi, loginToken, PEOPLE } from "./mock-apis";

const PASSWORD = "old-password-1";
const ADA = { id: 1, first_name: "Ada", age: 36, is_admin: true };
const GRACE = { id: 2, first_name: "Grace", age: 45.5, is_admin: false };
const ALAN = { id: 3, first_name: "Alan", age: 41, is_admin: false };

let token: string;
let api: MockApi;

test.beforeEach(async ({ supabase }) => {
  await supabase.createAccount("ada@example.com", PASSWORD);
  token = await loginToken("ada@example.com", PASSWORD);
  api = await createMockApi(token);
});

/** Calls the Mock API with its key. `path` starts after /data. */
const send = (method: string, path = "", body?: unknown) =>
  call(method, `/${api.id}/data${path}`, { key: api.api_key, body });

const success = (data: unknown, status = 200) => ({
  status,
  body: { status: "success", data },
});

const failure = (status: number, message: RegExp) => ({
  status,
  body: { status: "error", message: expect.stringMatching(message) },
});

test.describe("listing", () => {
  test("returns every record, oldest first, with real JSON values", async () => {
    expect(await send("GET")).toEqual(success([ADA, GRACE, ALAN]));
    // Changing a record doesn't move it.
    await send("PATCH", "/1", { age: 37 });
    expect(await send("GET")).toEqual(
      success([{ ...ADA, age: 37 }, GRACE, ALAN])
    );
  });

  test("pages through records", async () => {
    const page = (number: number, limit: number) =>
      send("GET", `?_page=${number}&_limit=${limit}`);
    expect(await page(1, 2)).toEqual(success([ADA, GRACE]));
    expect(await page(2, 2)).toEqual(success([ALAN]));
    expect(await page(3, 2)).toEqual(success([]));
    expect(await page(1, 9_000_000_000_000_000)).toEqual(
      success([ADA, GRACE, ALAN])
    );
    expect(await page(9_000_000_000_000_000, 9_000_000_000_000_000)).toEqual(
      success([])
    );
  });

  test("refuses invalid paging", async () => {
    for (const query of [
      "_page=1",
      "_limit=1",
      "_page=0&_limit=1",
      "_page=1&_limit=0",
      "_page=-1&_limit=1",
      "_page=1.5&_limit=1",
      "_page=one&_limit=1",
      "_page=&_limit=",
      "_page=1&_page=2&_limit=1",
    ]) {
      expect(await send("GET", `?${query}`), query).toEqual(
        failure(400, /_page.*_limit/)
      );
    }
  });

  test("filters by exact column values", async () => {
    const filter = (query: string) => send("GET", `?${query}`);
    expect(await filter("first_name=Ada")).toEqual(success([ADA]));
    expect(await filter("first_name=ada")).toEqual(success([]));
    expect(await filter("first_name=Ad")).toEqual(success([]));
    expect(await filter("age=45.5")).toEqual(success([GRACE]));
    expect(await filter("age=41.0")).toEqual(success([ALAN]));
    expect(await filter("is_admin=false")).toEqual(success([GRACE, ALAN]));
    expect(await filter("is_admin=false&age=41")).toEqual(success([ALAN]));
    expect(await filter("is_admin=false&_page=2&_limit=1")).toEqual(
      success([ALAN])
    );
  });

  test("filters text that looks like another datatype", async () => {
    await send("POST", "", { first_name: "41" });
    await send("POST", "", { first_name: "" });
    const ids = async (query: string) =>
      (await send("GET", `?${query}`)).body.data.map(
        (record: { id: number }) => record.id
      );
    expect(await ids("first_name=41")).toEqual([4]);
    expect(await ids("first_name=")).toEqual([5]);
  });

  test("refuses a filter that can't match", async () => {
    const filter = (query: string) => send("GET", `?${query}`);
    expect(await filter("height=1")).toEqual(failure(400, /height/));
    expect(await filter("id=1")).toEqual(failure(400, /id/));
    expect(await filter("First%20Name=Ada")).toEqual(failure(400, /First Name/));
    expect(await filter("age=old")).toEqual(failure(400, /age/));
    expect(await filter("age=")).toEqual(failure(400, /age/));
    expect(await filter("is_admin=1")).toEqual(failure(400, /is_admin/));
    expect(await filter("age=1&age=2")).toEqual(failure(400, /age/));
    expect(await filter("first_name=%00")).toEqual(failure(400, /first_name/));
  });

  test("refuses a malformed query string", async () => {
    for (const query of [
      "first_name=a;b",
      "first_name=50%",
      "first_name=%zz",
      "first_name=Ada&age=5%",
      "_page=1&_limit=2;",
    ]) {
      expect(await send("GET", `?${query}`), query).toEqual(
        failure(400, /query string/)
      );
    }
  });
});

test("returns one record", async () => {
  expect(await send("GET", "/2")).toEqual(success(GRACE));
});

test.describe("creating", () => {
  test("returns the saved record, with null for omitted columns", async () => {
    const full = { first_name: "Edsger", age: -0.5, is_admin: false };
    expect(await send("POST", "", full)).toEqual(
      success({ id: 4, ...full }, 201)
    );
    const partial = { id: 5, first_name: null, age: 7, is_admin: null };
    expect(await send("POST", "", { age: 7, first_name: null })).toEqual(
      success(partial, 201)
    );
    expect(await send("GET", "/5")).toEqual(success(partial));
    expect((await send("GET")).body.data).toHaveLength(5);
  });

  test("never reuses an id", async () => {
    await send("POST", "", {});
    await send("DELETE", "/4");
    expect((await send("POST", "", {})).body.data.id).toBe(5);
  });

  test("keeps text exactly as sent", async () => {
    const first_name = ` "quotes" 'n \\ <b>& \u2028 日本 🎉 `;
    const { body } = await send("POST", "", { first_name });
    expect(body.data.first_name).toBe(first_name);
    expect(
      await send("GET", `?first_name=${encodeURIComponent(first_name)}`)
    ).toEqual(success([body.data]));
  });
});

test("PATCH changes only the columns sent", async () => {
  const changed = { ...ADA, age: null, is_admin: false };
  expect(await send("PATCH", "/1", { age: null, is_admin: false })).toEqual(
    success(changed)
  );
  expect(await send("PATCH", "/1", {})).toEqual(success(changed));
  expect(await send("GET")).toEqual(success([changed, GRACE, ALAN]));
});

test("PUT replaces the whole record", async () => {
  const replaced = { id: 1, first_name: "Barbara", age: null, is_admin: null };
  expect(await send("PUT", "/1", { first_name: "Barbara" })).toEqual(
    success(replaced)
  );
  expect(await send("GET")).toEqual(success([replaced, GRACE, ALAN]));
});

test("a record from GET can be sent back as it is", async () => {
  expect(await send("PUT", "/1", ADA)).toEqual(success(ADA));
  expect(await send("PATCH", "/1", ADA)).toEqual(success(ADA));
  const changed = { ...ADA, age: 37 };
  expect(await send("PUT", "/1", changed)).toEqual(success(changed));
  expect(await send("PATCH", "/1", { id: 1, age: 38 })).toEqual(
    success({ ...ADA, age: 38 })
  );
  const { id, ...omitted } = ADA;
  expect(await send("PUT", "/1", { id })).toEqual(
    success({ id, first_name: null, age: null, is_admin: null })
  );
  expect(await send("PUT", "/1", omitted)).toEqual(success(ADA));
});

test("an id that isn't the record's own is refused", async () => {
  for (const id of [2, 0, 1.5, "1", null, true, [1]]) {
    for (const method of ["PUT", "PATCH"]) {
      expect(
        await send(method, "/1", { id, age: 1 }),
        `${method} ${JSON.stringify(id)}`
      ).toEqual(failure(400, /"id"/));
    }
  }
  // A new record's id is always assigned, even when it would be the next one.
  expect(await send("POST", "", { id: 4 })).toEqual(failure(400, /"id"/));
  expect(await send("GET")).toEqual(success([ADA, GRACE, ALAN]));
});

test("DELETE removes one record", async () => {
  expect((await send("DELETE", "/2")).status).toBe(200);
  expect(await send("GET")).toEqual(success([ADA, ALAN]));
  expect(await send("DELETE", "/2")).toEqual(failure(404, /Record/));
});

test("every address also works with a trailing slash", async () => {
  expect(await send("GET", "/")).toEqual(success([ADA, GRACE, ALAN]));
  expect(await send("GET", "/1/")).toEqual(success(ADA));
  expect((await send("POST", "/", {})).status).toBe(201);
  expect((await send("PUT", "/1/", {})).status).toBe(200);
  expect((await send("PATCH", "/1/", {})).status).toBe(200);
  expect((await send("DELETE", "/1/")).status).toBe(200);
});

test("a record that doesn't exist answers 404", async () => {
  for (const id of ["4", "0", "-1", "1.0", "one", "99999999999999999999"]) {
    for (const method of ["GET", "PUT", "PATCH", "DELETE"]) {
      const body = /P/.test(method) ? {} : undefined;
      expect(await send(method, `/${id}`, body), `${method} ${id}`).toEqual(
        failure(404, /Record/)
      );
    }
  }
});

test("invalid records are refused, naming the column", async () => {
  const invalid: [unknown, RegExp][] = [
    [{ height: 180 }, /height/],
    [{ "First Name": "Ada" }, /First Name/],
    [{ id: 9 }, /id/],
    [{ first_name: 5 }, /first_name/],
    [{ first_name: ["Ada"] }, /first_name/],
    [{ first_name: "a\0b" }, /first_name/],
    [{ age: "36" }, /age/],
    ['{"age":1e999}', /age/],
    [{ is_admin: "true" }, /is_admin/],
    [{ is_admin: 1 }, /is_admin/],
    [{ is_admin: {} }, /is_admin/],
    ["[]", /JSON object/],
    ["null", /JSON object/],
    ["{", /valid JSON/],
    ["{} {}", /valid JSON/],
  ];
  for (const [body, message] of invalid) {
    for (const [method, path] of [
      ["POST", ""],
      ["PUT", "/1"],
      ["PATCH", "/1"],
    ]) {
      expect(
        await send(method, path, body),
        `${method} ${JSON.stringify(body)}`
      ).toEqual(failure(400, message));
    }
  }
  expect(await send("GET")).toEqual(success([ADA, GRACE, ALAN]));
});

test("holds 1,000 records, even when requests arrive at once", async () => {
  api = await createMockApi(token, {
    records: Array(995).fill(PEOPLE.records[0]),
  });
  const answers = await Promise.all(
    Array.from({ length: 12 }, () => send("POST", "", {}))
  );
  const saved = answers.filter((answer) => answer.status === 201);
  expect(saved.map((answer) => answer.body.data.id).sort()).toEqual(
    [996, 997, 998, 999, 1000].sort()
  );
  expect(answers.filter((answer) => answer.status !== 201)).toEqual(
    Array(7).fill(failure(409, /1,000 records/))
  );

  // Changing a record needs no room, and deleting one makes some.
  expect((await send("PUT", "/1", {})).status).toBe(200);
  await send("DELETE", "/1");
  expect((await send("POST", "", {})).body.data.id).toBe(1001);
});

test("refuses a request over 100 KB", async () => {
  const body = (size: number) =>
    `{"first_name":"${"x".repeat(size - '{"first_name":""}'.length)}"}`;
  const limit = 100 * 1024;
  expect((await send("POST", "", body(limit))).status).toBe(201);
  for (const [method, path] of [
    ["POST", ""],
    ["PUT", "/1"],
    ["PATCH", "/1"],
  ]) {
    expect(await send(method, path, body(limit + 1))).toEqual(
      failure(413, /100 KB/)
    );
  }
  expect((await send("GET")).body.data).toHaveLength(4);
});

test("changes sent together are all kept", async () => {
  await Promise.all([
    send("PATCH", "/1", { first_name: "Augusta" }),
    send("PATCH", "/1", { age: 1 }),
    send("PATCH", "/1", { is_admin: null }),
  ]);
  expect(await send("GET", "/1")).toEqual(
    success({ id: 1, first_name: "Augusta", age: 1, is_admin: null })
  );
});

test("one Mock API's records and key don't reach another's", async () => {
  const other = await createMockApi(token, { records: [] });
  const path = `/${other.id}/data`;
  expect(await call("GET", path, { key: other.api_key })).toEqual(success([]));
  expect(await call("GET", path, { key: api.api_key })).toEqual(
    failure(401, /API Key/)
  );
  await call("POST", path, { key: other.api_key, body: {} });
  await call("DELETE", `${path}/1`, { key: other.api_key });
  expect(await send("GET")).toEqual(success([ADA, GRACE, ALAN]));
});
