"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";
import { formatDay, formatNumber, getUsage, UsageReport } from "@/utils/usage";
import { usePlanStore } from "@/store/usePlanStore";
import { Button } from "@/components/ui/button";
import { MockApiMeter } from "@/components/billing/MockApiMeter";
import { CallsChart } from "./CallsChart";

const Card = ({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) => (
  <section
    aria-labelledby={id}
    className="rounded-xl border border-slate-200 bg-white shadow-sm"
  >
    <header className="border-b border-slate-100 px-5 py-3.5">
      <h2 id={id} className="font-semibold text-slate-900">
        {title}
      </h2>
      <p className="text-sm text-slate-500">{description}</p>
    </header>
    <div className="p-5">{children}</div>
  </section>
);

const Stat = ({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) => (
  <div className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-5">
    <p className="text-sm text-slate-500">{label}</p>
    <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
      {value}
    </p>
    {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
  </div>
);

/** "2 of 1,000", in red once the limit is reached. */
const OfLimit = ({ used, limit }: { used: number; limit?: number }) => (
  <span
    className={
      limit !== undefined && used >= limit ? "font-medium text-red-700" : ""
    }
  >
    {formatNumber(used)}
    {limit !== undefined && (
      <span className="text-slate-500"> of {formatNumber(limit)}</span>
    )}
  </span>
);

const UsageView = ({ report }: { report: UsageReport }) => {
  const plan = usePlanStore((state) => state.plan);
  const today = report.days[report.days.length - 1];
  const calls = report.days.reduce((sum, d) => sum + d.calls, 0);
  const errors = report.days.reduce((sum, d) => sum + d.errors, 0);
  const share = calls > 0 ? Math.round((errors / calls) * 100) : 0;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Calls today" value={formatNumber(today?.calls ?? 0)} />
        <Stat label="Calls in the last 30 days" value={formatNumber(calls)} />
        <Stat
          label="Errors in the last 30 days"
          value={formatNumber(errors)}
          note={calls > 0 ? `${share}% of calls` : undefined}
        />
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-5">
          <MockApiMeter count={report.mock_apis.length} />
          <p className="mt-2 text-xs text-slate-500">
            {plan ? `On the ${plan.name} plan.` : "\u00a0"}{" "}
            <Link
              href="/app/billing"
              className="rounded font-medium text-sky-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Compare plans
            </Link>
          </p>
        </div>
      </div>

      <Card
        id="usage-daily"
        title="Calls per day"
        description="All your Mock APIs together, over the last 30 days."
      >
        <div className="pt-10">
          <CallsChart days={report.days} />
        </div>
        <details className="group mt-4 text-sm">
          <summary className="cursor-pointer rounded font-medium text-sky-700 outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
            Show as a table
          </summary>
          <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-slate-200">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Day</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Calls</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Errors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
                {[...report.days].reverse().map((d, i) => (
                  <tr key={d.day}>
                    <th scope="row" className="px-3 py-1.5 font-normal">
                      {i === 0 ? "Today" : formatDay(d.day)}
                    </th>
                    <td className="px-3 py-1.5 text-right">{formatNumber(d.calls)}</td>
                    <td className="px-3 py-1.5 text-right">{formatNumber(d.errors)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>

      <Card
        id="usage-mock-apis"
        title="By Mock API"
        description="Each Mock API against your plan's limits, most called first."
      >
        {report.mock_apis.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
            You have no Mock APIs yet.
            <Button asChild size="sm">
              <Link href="/app/mock-apis/new">
                <Plus size={16} className="mr-1.5" aria-hidden />
                New Mock API
              </Link>
            </Button>
          </div>
        ) : (
          <div className="-mx-5 -mb-5 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-slate-100 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-2 font-medium">Mock API</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Records</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Columns</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Calls today</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Calls, 30 days</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium">Errors, 30 days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
                {report.mock_apis.map((api) => (
                  <tr key={api.id}>
                    <th scope="row" className="px-5 py-3 font-normal">
                      <Link
                        href={`/app/mock-apis#mock-api-${api.id}`}
                        className="rounded font-medium text-slate-900 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-400"
                      >
                        {api.name}
                      </Link>
                      <span className="block font-mono text-xs text-slate-500">
                        /{api.id}/data
                      </span>
                    </th>
                    <td className="px-3 py-3 text-right">
                      <OfLimit used={api.record_count} limit={plan?.limits.records} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <OfLimit used={api.column_count} limit={plan?.limits.columns} />
                    </td>
                    <td className="px-3 py-3 text-right">{formatNumber(api.calls_today)}</td>
                    <td className="px-3 py-3 text-right">{formatNumber(api.calls)}</td>
                    <td className="px-5 py-3 text-right">{formatNumber(api.errors)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
};

/** How much of the plan is used, and how often each Mock API is called. */
export const UsagePage = () => {
  const [report, setReport] = useState<UsageReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setReport(await getUsage());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Usage
          </h1>
          <p className="mt-1 text-slate-500">
            How often your Mock APIs are called, by day in UTC. Only calls with
            the right API Key from an Allowed Domain count.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw
            size={14}
            className={`mr-1.5 ${loading ? "animate-spin" : ""}`}
            aria-hidden
          />
          Refresh
        </Button>
      </div>

      {failed && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
        >
          Couldn&apos;t load your usage.
          <Button variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      {report ? (
        // Keeps the last numbers while refreshing, dimmed.
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <UsageView report={report} />
        </div>
      ) : (
        !failed && (
          <div aria-label="Loading usage" className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
              ))}
            </div>
            <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
          </div>
        )
      )}
    </div>
  );
};
