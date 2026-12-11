import { MockApi } from "@/components/types";
import { mockApiUrl } from "@/utils/mockApis";
import { SampleRequests } from "./SampleRequests";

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

/** How to call a Mock API: its endpoints and a request to copy. */
export const MockApiUsage = ({ mockApi }: { mockApi: MockApi }) => {
  const path = new URL(mockApiUrl(mockApi)).pathname;
  return (
    <>
      <div className="min-w-0">
        <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Endpoints
        </h3>
        <ul className="mt-1.5 divide-y divide-slate-100 overflow-hidden rounded-md border border-slate-200 text-sm">
          {ENDPOINTS.map(([method, suffix, description]) => (
            <li
              key={method + suffix}
              className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:gap-3"
            >
              <code className="flex min-w-0 items-center gap-2 font-mono text-[13px] sm:w-64 sm:shrink-0">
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
              <span className="pl-[4.5rem] text-slate-500 sm:pl-0">
                {description}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <SampleRequests mockApi={mockApi} />
    </>
  );
};
