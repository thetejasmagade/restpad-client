import type { SampleValue } from "@/components/types";
import { FAKE_SUPABASE_URL, SERVICE_URL } from "./urls";

type Values = Record<string, SampleValue>;

export interface MockApi {
  id: string;
  name: string;
  api_key: string;
  allowed_domains: string[];
  columns: { title: string; key: string; type: string }[];
  record_count: number;
  created_at: string;
}

interface CallOptions {
  token?: string;
  key?: string;
  /** The website the request claims to come from. */
  origin?: string;
  /** Sent as JSON, or exactly as given when it's a string. */
  body?: unknown;
}

/** Sends one request to the Go service, as any program could. */
export const call = async (
  method: string,
  path: string,
  { token, key, origin, body }: CallOptions = {}
) => {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (key) headers["x-api-key"] = key;
  if (origin) headers.Origin = origin;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(SERVICE_URL + path, {
    method,
    headers,
    body:
      body === undefined || typeof body === "string"
        ? body
        : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

/** Signs in to an existing account and returns its login token. */
export const loginToken = async (email: string, password: string) => {
  const res = await fetch(
    `${FAKE_SUPABASE_URL}/auth/v1/token?grant_type=password`,
    { method: "POST", body: JSON.stringify({ email, password }) }
  );
  if (!res.ok) throw new Error(`Signing in answered ${res.status}`);
  const { access_token } = await res.json();
  return access_token as string;
};

export const MOCK_APIS = "/app/api/v1/mock-apis";

/** A valid Mock API with one column of each datatype and three records. */
export const PEOPLE = {
  name: "People",
  allowed_domains: ["*"],
  columns: [
    { title: "First Name", type: "string" },
    { title: "Age", type: "number" },
    { title: "Is Admin", type: "boolean" },
  ],
  records: [
    { first_name: "Ada", age: 36, is_admin: true },
    { first_name: "Grace", age: 45.5, is_admin: false },
    { first_name: "Alan", age: 41, is_admin: false },
  ] as Values[],
};

export const createMockApi = async (
  token: string,
  changes: Partial<typeof PEOPLE> = {}
): Promise<MockApi> => {
  const { status, body } = await call("POST", MOCK_APIS, {
    token,
    body: { ...PEOPLE, ...changes },
  });
  if (status !== 201) {
    throw new Error(`Creating answered ${status}: ${body.message}`);
  }
  return body.data;
};
