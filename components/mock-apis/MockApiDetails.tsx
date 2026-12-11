import { MockApi } from "@/components/types";
import { mockApiUrl } from "@/utils/mockApis";
import { CopyButton } from "./CopyButton";

const Label = ({ children }: { children: React.ReactNode }) => (
  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
    {children}
  </dt>
);

const Copyable = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0">
    <Label>{label}</Label>
    <dd className="mt-1.5 flex items-center gap-2">
      <code className="min-w-0 flex-1 break-all rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[13px] leading-5 text-slate-800">
        {value}
      </code>
      <CopyButton label={label} value={value} />
    </dd>
  </div>
);

const TYPE_COLOURS: Record<string, string> = {
  string: "bg-sky-50 text-sky-700 ring-sky-200",
  number: "bg-amber-50 text-amber-700 ring-amber-200",
  boolean: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

/** Everything needed to call a Mock API. */
export const MockApiDetails = ({ mockApi }: { mockApi: MockApi }) => {
  const domains = mockApi.allowed_domains;
  return (
    <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
      <div className="min-w-0 sm:col-span-2">
        <Copyable label="URL" value={mockApiUrl(mockApi)} />
      </div>
      <div className="min-w-0 sm:col-span-2">
        <Copyable label="API Key" value={mockApi.api_key} />
      </div>
      <div className="min-w-0">
        <Label>Columns</Label>
        <dd className="mt-1.5 flex flex-wrap gap-1.5 text-sm">
          {mockApi.columns.map(({ key, type }) => (
            <span
              key={key}
              className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-slate-200 bg-white py-0.5 pl-2 pr-1"
            >
              <code className="break-all font-mono text-[13px] text-slate-800">
                {key}
              </code>
              <span
                className={`rounded px-1.5 text-xs ring-1 ring-inset ${
                  TYPE_COLOURS[type] ?? "bg-slate-50 text-slate-600 ring-slate-200"
                }`}
              >
                {type}
              </span>
            </span>
          ))}
        </dd>
      </div>
      <div className="min-w-0">
        <Label>Allowed Domains</Label>
        <dd className="mt-1.5 text-sm text-slate-800">
          <span className="break-words">{domains.join(", ")}</span>
          {domains.includes("*") && (
            <span className="ml-2 text-slate-500">Any domain can call it</span>
          )}
        </dd>
      </div>
    </dl>
  );
};
