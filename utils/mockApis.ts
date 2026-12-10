import { MockApi, MockApiDraft, MockApiSettings } from "@/components/types";
import { apiHandler } from "./apiHandler";

/** One request to the service's Mock API routes. Rejects with a message that
 * can be shown to the owner. */
const request = async (path: string, method: string, body?: unknown) =>
  (
    await apiHandler(`mock-apis${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  ).data;

export const listMockApis = (): Promise<MockApi[]> => request("", "GET");

export const createMockApi = (
  settings: MockApiSettings,
  draft: MockApiDraft
): Promise<MockApi> => request("", "POST", { ...settings, ...draft });

export const updateMockApi = (
  id: string,
  settings: MockApiSettings
): Promise<MockApi> => request(`/${id}`, "PATCH", settings);

export const regenerateApiKey = (id: string): Promise<MockApi> =>
  request(`/${id}/regenerate-key`, "POST");

export const deleteMockApi = (id: string): Promise<void> =>
  request(`/${id}`, "DELETE");

/** Where callers send their requests. */
export const mockApiUrl = ({ id }: MockApi): string =>
  `${new URL(process.env.NEXT_PUBLIC_SERVER_API_URL!).origin}/${id}/data`;
