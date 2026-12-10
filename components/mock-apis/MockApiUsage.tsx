import { MockApi } from "@/components/types";
import { mockApiUrl } from "@/utils/mockApis";
import { CopyButton } from "./CopyButton";

const ENDPOINTS = [
  ["GET", "", "List records. Page with _page and _limit, filter by column."],
  ["POST", "", "Create a record."],
  ["GET", "/{record_id}", "Get one record."],
  ["PUT", "/{record_id}", "Replace a record."],
  ["PATCH", "/{record_id}", "Change some columns of a record."],
  ["DELETE", "/{record_id}", "Delete a record."],
];

const sampleRequest = (mockApi: MockApi) => `fetch("${mockApiUrl(mockApi)}", {
  headers: { "x-api-key": "${mockApi.api_key}" },
})
  .then((res) => res.json())
  .then(({ data, message }) => console.log(data ?? message));`;

/** How to call a Mock API: its endpoints and a request to copy. */
export const MockApiUsage = ({ mockApi }: { mockApi: MockApi }) => {
  const path = new URL(mockApiUrl(mockApi)).pathname;
  const domains = mockApi.allowed_domains;
  return (
    <>
      <div className="min-w-0">
        <h3 className="text-sm text-gray-600">Endpoints</h3>
        <ul className="mt-1 space-y-2 text-sm">
          {ENDPOINTS.map(([method, suffix, description]) => (
            <li key={method + suffix}>
              <code className="break-all">
                <span className="font-semibold">{method}</span> {path}
                {suffix}
              </code>
              <span className="block text-gray-600">{description}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm text-gray-600">Sample request</h3>
          <CopyButton label="sample request" value={sampleRequest(mockApi)} />
        </div>
        <pre className="mt-1 whitespace-pre-wrap break-all rounded-md bg-gray-50 border border-gray-300 p-2 text-sm">
          <code>{sampleRequest(mockApi)}</code>
        </pre>
        {!domains.includes("*") && (
          <p className="mt-1 break-words text-sm text-gray-600">
            This only works from {domains.join(", ")}.
          </p>
        )}
      </div>
    </>
  );
};
