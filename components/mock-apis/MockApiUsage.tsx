import { MockApi } from "@/components/types";
import { mockApiUrl } from "@/utils/mockApis";
import { sampleQueries } from "@/utils/sampleRequests";
import dynamic from "next/dynamic";
import { Fragment } from "react";

// highlight.js is about 35 kB gzipped. It loads when a sample is first shown,
// not with the page: on Services the samples start folded away.
const SampleRequests = dynamic(
  () => import("./SampleRequests").then((m) => m.SampleRequests),
  {
    ssr: false,
    loading: () => (
      <div
        aria-busy="true"
        aria-label="Loading sample requests"
        className="h-40 animate-pulse rounded-md bg-slate-900/90"
      />
    ),
  }
);

/** Every route, with real examples of paging and filtering this Mock API. */
const endpoints = (mockApi: MockApi) => [
  ["GET", "", "List every record."],
  ...sampleQueries(mockApi.columns)
    .filter(({ id }) => id !== "all")
    .map(({ query, id }) => [
      "GET",
      query,
      id === "page"
        ? "One page: page 1, 10 records per page."
        : `Only records with this ${decodeURIComponent(query.slice(1).split("=")[0])}. Combine with other columns or paging.`,
    ]),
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
          {endpoints(mockApi).map(([method, suffix, description]) => (
            <li
              key={method + suffix}
              className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:gap-3"
            >
              <code className="flex min-w-0 items-center gap-2 font-mono text-[13px] sm:w-72 sm:shrink-0">
                <span
                  className={`w-16 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-semibold ring-1 ring-inset ${METHOD_COLOURS[method]}`}
                >
                  {method}
                </span>{" "}
                <span className="text-slate-800 [overflow-wrap:anywhere]">
                  {path}
                  {/* Long examples break before ? and &, not mid-word. */}
                  {suffix.split(/(?=[?&])/).map((part, i) => (
                    <Fragment key={i}>
                      {i > 0 && <wbr />}
                      {part}
                    </Fragment>
                  ))}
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
