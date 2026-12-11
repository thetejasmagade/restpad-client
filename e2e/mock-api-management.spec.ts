import { titleToKey } from "@/utils/mockApiColumns";
import { test, expect } from "./fixtures";
import {
  call,
  createMockApi,
  loginToken,
  MOCK_APIS,
  PEOPLE,
} from "./mock-apis";

const PASSWORD = "old-password-1";
let ada: string;
let grace: string;

test.beforeEach(async ({ supabase }) => {
  await supabase.createAccount("ada@example.com", PASSWORD);
  await supabase.createAccount("grace@example.com", PASSWORD);
  ada = await loginToken("ada@example.com", PASSWORD);
  grace = await loginToken("grace@example.com", PASSWORD);
});

const failure = (status: number, message: string | RegExp) => ({
  status,
  body: {
    status: "error",
    message:
      typeof message === "string" ? message : expect.stringMatching(message),
  },
});

test.describe("creating", () => {
  test("answers with the new Mock API", async () => {
    const { status, body } = await call("POST", MOCK_APIS, {
      token: ada,
      body: { ...PEOPLE, name: "  People  " },
    });

    expect(status).toBe(201);
    expect(body).toEqual({
      status: "success",
      data: {
        id: expect.stringMatching(/^[0-9a-z]{5}$/),
        name: "People",
        api_key: expect.stringMatching(/^\w{32,}$/),
        allowed_domains: ["*"],
        columns: [
          { title: "First Name", key: "first_name", type: "string" },
          { title: "Age", key: "age", type: "number" },
          { title: "Is Admin", key: "is_admin", type: "boolean" },
        ],
        record_count: 3,
        created_at: expect.any(String),
      },
    });
    const age = Date.now() - Date.parse(body.data.created_at);
    expect(Math.abs(age)).toBeLessThan(60_000);
  });

  test("gives every Mock API its own id and key", async () => {
    const first = await createMockApi(ada);
    const second = await createMockApi(ada);
    expect(second.id).not.toBe(first.id);
    expect(second.api_key).not.toBe(first.api_key);
  });

  test("turns titles into the same keys as the web app", async () => {
    const titles = [
      "First Name",
      "lastName",
      "  Column 1  ",
      "URL",
      "userID2Name",
      "HTMLPage",
      "a1B2c3",
      "--weird__title!!",
      "Straße Größe",
      "naïveÉcole",
      "日本 Name",
      "tab\tand\nnewline",
      "\ufeffbom",
      "\u0085nextLine",
      "\u212Aelvin",
      "İstanbul",
      "2ndPlace",
      "ABc",
      "_private",
      "emoji 🎉Party",
    ];
    const keys = titles.map(titleToKey);
    expect(new Set(keys).size).toBe(titles.length);

    const { columns } = await createMockApi(ada, {
      columns: titles.map((title) => ({ title, type: "string" })),
      records: [Object.fromEntries(keys.map((key) => [key, "x"]))],
    });
    expect(columns.map((column) => column.key)).toEqual(keys);
  });

  test("stores Allowed Domains without scheme, trailing slash or capitals", async () => {
    const { allowed_domains } = await createMockApi(ada, {
      allowed_domains: [
        "https://Example.com/",
        " http://localhost:3000 ",
        "www.example.com",
        "HTTPS://example.com",
        "",
      ],
    });
    expect(allowed_domains).toEqual([
      "example.com",
      "localhost:3000",
      "www.example.com",
    ]);
  });

  const column = (title: string, type = "string") => ({ title, type });
  const invalid: [string, object | string, RegExp][] = [
    ["no name", { name: "  " }, /name/],
    ["a name with a null character", { name: "a\0b" }, /name/],
    ["no Allowed Domains", { allowed_domains: [] }, /Allowed Domain/],
    ["only blank Allowed Domains", { allowed_domains: [" "] }, /Allowed Domain/],
    ["missing Allowed Domains", { allowed_domains: null }, /Allowed Domain/],
    [
      "an Allowed Domain with a path",
      { allowed_domains: ["example.com/shop"] },
      /example\.com\/shop/,
    ],
    [
      "a subdomain wildcard",
      { allowed_domains: ["*.example.com"] },
      /\*\.example\.com/,
    ],
    ["another scheme", { allowed_domains: ["ftp://a.com"] }, /ftp:\/\/a\.com/],
    ["no columns", { columns: [], records: [] }, /column/],
    ["an empty title", { columns: [column(" ")], records: [] }, /title/],
    [
      "a title without letters or digits",
      { columns: [column("!!!")], records: [] },
      /!!!/,
    ],
    ["a title that becomes id", { columns: [column(" ID ")], records: [] }, /id/],
    [
      "two titles with one key",
      { columns: [column("First Name"), column("firstName")], records: [] },
      /first_name/,
    ],
    ["no datatype", { columns: [column("Age", "")], records: [] }, /Age/],
    [
      "an unknown datatype",
      { columns: [column("Born", "date")], records: [] },
      /Born/,
    ],
    ["a record with an unknown column", { records: [{ height: 1 }] }, /height/],
    ["a record with an id", { records: [{ id: 7, age: 1 }] }, /id/],
    ["a record with the wrong datatype", { records: [{ age: "36" }] }, /age/],
    ["a record that isn't an object", { records: [5] }, /JSON/],
    ["a null record", { records: [null] }, /object/],
    ["broken JSON", "{", /JSON/],
    ["an empty body", "", /JSON/],
    ["a body that isn't an object", "[]", /JSON/],
  ];
  for (const [what, changes, message] of invalid) {
    test(`refuses ${what}`, async () => {
      const body =
        typeof changes === "string" ? changes : { ...PEOPLE, ...changes };
      expect(await call("POST", MOCK_APIS, { token: ada, body })).toEqual(
        failure(400, message)
      );
      // Nothing is half saved.
      const { body: list } = await call("GET", MOCK_APIS, { token: ada });
      expect(list.data).toEqual([]);
    });
  }

  test("allows 20 columns and refuses 21", async () => {
    const columns = (count: number) =>
      Array.from({ length: count }, (_, i) => column(`Column ${i + 1}`));
    const create = (count: number) =>
      call("POST", MOCK_APIS, {
        token: ada,
        body: { ...PEOPLE, columns: columns(count), records: [] },
      });
    expect((await create(20)).status).toBe(201);
    expect(await create(21)).toEqual(failure(400, /20 columns/));
  });

  test("allows 1,000 records and refuses 1,001", async () => {
    const create = (count: number) =>
      call("POST", MOCK_APIS, {
        token: ada,
        body: { ...PEOPLE, records: Array(count).fill({ age: 1 }) },
      });
    const { status, body } = await create(1000);
    expect(status).toBe(201);
    expect(body.data.record_count).toBe(1000);
    expect(await create(1001)).toEqual(failure(409, /1,000 records/));
  });

  test("allows 5 Mock APIs per owner, even when requests arrive at once", async () => {
    const answers = await Promise.all(
      Array.from({ length: 12 }, () =>
        call("POST", MOCK_APIS, { token: ada, body: PEOPLE })
      )
    );
    const refused = answers.filter((answer) => answer.status !== 201);
    expect(refused).toEqual(Array(7).fill(failure(409, /5 Mock APIs/)));
    const { body } = await call("GET", MOCK_APIS, { token: ada });
    expect(body.data).toHaveLength(5);

    // The limit is per owner, and deleting one makes room.
    await createMockApi(grace);
    await call("DELETE", `${MOCK_APIS}/${body.data[0].id}`, { token: ada });
    await createMockApi(ada);
  });

  test("refuses a request over 100 KB", async () => {
    const body = (size: number) => {
      const empty = JSON.stringify({ ...PEOPLE, name: "" });
      return empty.replace(
        '"name":""',
        `"name":"${"x".repeat(size - empty.length)}"`
      );
    };
    const limit = 100 * 1024;
    const send = (size: number) =>
      call("POST", MOCK_APIS, { token: ada, body: body(size) });
    expect((await send(limit)).status).toBe(201);
    expect(await send(limit + 1)).toEqual(failure(413, /100 KB/));
  });
});

test.describe("viewing", () => {
  test("lists the owner's Mock APIs, newest first", async () => {
    expect(await call("GET", MOCK_APIS, { token: ada })).toEqual({
      status: 200,
      body: { status: "success", data: [] },
    });

    const first = await createMockApi(ada, { name: "First" });
    const second = await createMockApi(ada, { name: "Second" });
    await createMockApi(grace, { name: "Grace's" });

    const { body } = await call("GET", MOCK_APIS, { token: ada });
    expect(body.data).toEqual([second, first]);
  });

  test("shows one Mock API with its current record count", async () => {
    const api = await createMockApi(ada);
    await call("DELETE", `/${api.id}/data/1`, { key: api.api_key });
    expect(await call("GET", `${MOCK_APIS}/${api.id}`, { token: ada })).toEqual({
      status: 200,
      body: { status: "success", data: { ...api, record_count: 2 } },
    });
  });
});

test.describe("editing", () => {
  test("changes only what is sent", async () => {
    const api = await createMockApi(ada);
    const edit = (body: object) =>
      call("PATCH", `${MOCK_APIS}/${api.id}`, { token: ada, body });

    const renamed = { ...api, name: "Staff" };
    expect(await edit({ name: " Staff " })).toEqual({
      status: 200,
      body: { status: "success", data: renamed },
    });
    expect(await edit({ allowed_domains: ["https://example.com/"] })).toEqual({
      status: 200,
      body: {
        status: "success",
        data: { ...renamed, allowed_domains: ["example.com"] },
      },
    });
  });

  test("refuses invalid values", async () => {
    const api = await createMockApi(ada);
    const edit = (body: unknown) =>
      call("PATCH", `${MOCK_APIS}/${api.id}`, { token: ada, body });

    expect(await edit({ name: "" })).toEqual(failure(400, /name/));
    expect(await edit({ name: "Staff", allowed_domains: [] })).toEqual(
      failure(400, /Allowed Domain/)
    );
    expect(await edit("nope")).toEqual(failure(400, /JSON/));
    const { body } = await call("GET", `${MOCK_APIS}/${api.id}`, { token: ada });
    expect(body.data).toEqual(api);
  });
});

test("a regenerated key replaces the old one immediately", async () => {
  const api = await createMockApi(ada);
  const { status, body } = await call(
    "POST",
    `${MOCK_APIS}/${api.id}/regenerate-key`,
    { token: ada }
  );
  expect(status).toBe(200);
  expect(body.data).toEqual({ ...api, api_key: expect.any(String) });
  expect(body.data.api_key).not.toBe(api.api_key);

  const list = (key: string) => call("GET", `/${api.id}/data`, { key });
  expect((await list(api.api_key)).status).toBe(401);
  expect((await list(body.data.api_key)).status).toBe(200);
});

test("a deleted Mock API is gone for its owner and its callers", async () => {
  const api = await createMockApi(ada);
  const path = `${MOCK_APIS}/${api.id}`;
  expect((await call("DELETE", path, { token: ada })).status).toBe(200);

  expect(await call("GET", path, { token: ada })).toEqual(
    failure(404, /Mock API/)
  );
  expect((await call("DELETE", path, { token: ada })).status).toBe(404);
  expect(
    await call("GET", `/${api.id}/data`, { key: api.api_key })
  ).toEqual(failure(404, /Mock API/));
});

test("another owner's Mock API looks like one that doesn't exist", async () => {
  const api = await createMockApi(ada);
  for (const id of [api.id, "0".repeat(api.id.length), "%00", "%ff", "'--"]) {
    const path = `${MOCK_APIS}/${id}`;
    const token = grace;
    const answers = [
      await call("GET", path, { token }),
      await call("PATCH", path, { token, body: { name: "Mine" } }),
      await call("POST", `${path}/regenerate-key`, { token }),
      await call("DELETE", path, { token }),
    ];
    expect(answers).toEqual(Array(4).fill(failure(404, /Mock API/)));
  }
  const { body } = await call("GET", `${MOCK_APIS}/${api.id}`, { token: ada });
  expect(body.data).toEqual(api);
});

test("every management call needs a login token", async () => {
  const { id } = await createMockApi(ada);
  const calls = [
    ["POST", MOCK_APIS],
    ["GET", MOCK_APIS],
    ["GET", `${MOCK_APIS}/${id}`],
    ["PATCH", `${MOCK_APIS}/${id}`],
    ["POST", `${MOCK_APIS}/${id}/regenerate-key`],
    ["DELETE", `${MOCK_APIS}/${id}`],
  ];
  for (const [method, path] of calls) {
    expect(await call(method, path)).toEqual(failure(401, /token/i));
    expect(await call(method, path, { token: "made.up.token" })).toEqual(
      failure(401, /token/i)
    );
  }
});
