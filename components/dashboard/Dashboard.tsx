"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, RefreshCw, Settings } from "lucide-react";
import { MockApi } from "@/components/types";
import { listMockApis, mockApiUrl } from "@/utils/mockApis";
import { useDefaultAppStore } from "@/store/useDefaultAppStore";
import { Button } from "@/components/ui/button";

// The service's limit for every owner.
const MAX_MOCK_APIS = 5;
// The newest few; the rest are on the Mock APIs page.
const SHOWN = 4;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const Panel = ({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section
    aria-labelledby={id}
    className="rounded-xl border border-slate-200 bg-white shadow-sm"
  >
    <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <h2 id={id} className="font-semibold text-slate-900">
        {title}
      </h2>
      {action}
    </header>
    {children}
  </section>
);

const FirstSteps = () => (
  <div className="px-5 py-5">
    <p className="text-sm text-slate-600">
      You don&apos;t have any Mock APIs yet. It takes three steps:
    </p>
    <ol className="mt-4 space-y-3 text-sm text-slate-700">
      {[
        "Add the columns your records need and pick a datatype for each.",
        "Generate the Mock API and copy its URL and API Key.",
        "Call it from your app with one of the sample requests.",
      ].map((step, i) => (
        <li key={step} className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold tabular-nums text-slate-600">
            {i + 1}
          </span>
          <span className="pt-0.5">{step}</span>
        </li>
      ))}
    </ol>
    <Button asChild className="mt-5">
      <Link href="/app/mock-apis/new">Open the API Builder</Link>
    </Button>
  </div>
);

const MockApiRows = ({ mockApis }: { mockApis: MockApi[] }) => (
  <ul className="divide-y divide-slate-100">
    {mockApis.slice(0, SHOWN).map((mockApi) => (
      <li
        key={mockApi.id}
        className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:gap-4"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-900">{mockApi.name}</p>
          <code className="block truncate font-mono text-xs text-slate-500">
            {new URL(mockApiUrl(mockApi)).pathname}
          </code>
        </div>
        <p className="shrink-0 text-sm tabular-nums text-slate-500">
          {plural(mockApi.record_count, "record")} ·{" "}
          {plural(mockApi.columns.length, "column")}
        </p>
      </li>
    ))}
  </ul>
);

/** Where the signed-in user lands: their Mock APIs and what to do next. */
export const Dashboard = () => {
  const { userInfo } = useDefaultAppStore();
  const [mockApis, setMockApis] = useState<MockApi[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    setMockApis(null);
    listMockApis()
      .then(setMockApis)
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const firstName = userInfo.fullName?.trim().split(/\s+/)[0];
  const count = mockApis?.length ?? 0;

  let body: React.ReactNode;
  if (failed) {
    body = (
      <div role="alert" className="px-5 py-5 text-sm text-slate-700">
        <p>Your Mock APIs couldn&apos;t be loaded.</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={load}>
          <RefreshCw size={14} className="mr-1.5" aria-hidden />
          Try again
        </Button>
      </div>
    );
  } else if (!mockApis) {
    body = (
      <div aria-busy="true" aria-label="Loading your Mock APIs" className="space-y-3 px-5 py-4">
        {[0, 1].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded-md bg-slate-100" />
        ))}
      </div>
    );
  } else if (mockApis.length === 0) {
    body = <FirstSteps />;
  } else {
    body = <MockApiRows mockApis={mockApis} />;
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          {firstName ? `Hi ${firstName}. ` : ""}Here&apos;s where your Mock APIs
          stand.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel
          id="dashboard-mock-apis"
          title="Your Mock APIs"
          action={
            mockApis && mockApis.length > 0 ? (
              <Link
                href="/app/mock-apis"
                className="inline-flex items-center gap-1 rounded text-sm font-medium text-sky-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {mockApis.length > SHOWN
                  ? `See all ${mockApis.length}`
                  : "Manage"}
                <ArrowRight size={14} aria-hidden />
              </Link>
            ) : null
          }
        >
          {body}
        </Panel>

        <Panel id="dashboard-plan" title={`${userInfo.plan} plan`}>
          <div className="space-y-4 px-5 py-4">
            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-slate-700">Mock APIs</span>
                <span className="tabular-nums text-slate-500">
                  {mockApis ? `${count} of ${MAX_MOCK_APIS}` : "–"}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Mock APIs used"
                aria-valuemin={0}
                aria-valuemax={MAX_MOCK_APIS}
                aria-valuenow={mockApis ? count : undefined}
                className="h-2 overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className={`h-full rounded-full ${
                    count >= MAX_MOCK_APIS ? "bg-red-500" : "bg-emerald-500"
                  }`}
                  style={{
                    width: `${(Math.min(count, MAX_MOCK_APIS) / MAX_MOCK_APIS) * 100}%`,
                  }}
                />
              </div>
              {mockApis && count >= MAX_MOCK_APIS && (
                <p className="mt-2 text-xs text-slate-500">
                  Delete one on the Mock APIs page to make another.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              {count < MAX_MOCK_APIS && (
                <Button asChild variant="outline" className="justify-start">
                  <Link href="/app/mock-apis/new">
                    <Plus size={16} className="mr-2" aria-hidden />
                    New Mock API
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" className="justify-start">
                <Link href="/app/settings">
                  <Settings size={16} className="mr-2" aria-hidden />
                  Profile and settings
                </Link>
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};
