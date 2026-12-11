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

const METHOD_COLOURS: Record<string, string> = {
  GET: "bg-sky-50 text-sky-700 ring-sky-200",
  POST: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PUT: "bg-amber-50 text-amber-700 ring-amber-200",
  PATCH: "bg-violet-50 text-violet-700 ring-violet-200",
  DELETE: "bg-red-50 text-red-700 ring-red-200",
};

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
        <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Endpoints
        </h3>
        <ul className="mt-1.5 divide-y divide-slate-100 rounded-md border border-slate-200 text-sm">
          {ENDPOINTS.map(([method, suffix, description]) => (
            <li
              key={method + suffix}
              className="px-3 py-2"
            >
              <code className="flex min-w-0 items-center gap-2 font-mono text-[13px]">
                <span
                  className={`w-16 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-semibold ring-1 ring-inset ${METHOD_COLOURS[method]}`}
                >
                  {method}
                </span>{" "}
                <span className="break-all text-slate-800">
                  {path}
                  {suffix}
                </span>
              </code>
              <span className="mt-1 block pl-[4.5rem] text-slate-500">
                {description}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0">
        <div className="overflow-hidden rounded-md border border-slate-800 bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-slate-700 px-3 py-1.5">
            <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Sample request
            </h3>
            <CopyButton label="sample request" value={sampleRequest(mockApi)} />
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap break-all p-3 font-mono text-[13px] leading-5 text-slate-100">
            <code>{sampleRequest(mockApi)}</code>
          </pre>
        </div>
        {!domains.includes("*") && (
          <p className="mt-1.5 break-words text-sm text-slate-500">
            This only works from {domains.join(", ")}.
          </p>
        )}
      </div>
    </>
  );
};
