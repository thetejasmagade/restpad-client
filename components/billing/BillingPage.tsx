"use client";
import { useEffect, useState } from "react";
import { Check, Info } from "lucide-react";
import { listMockApis } from "@/utils/mockApis";
import { formatPrice, Plan, perMockApi } from "@/utils/plans";
import { usePlanStore } from "@/store/usePlanStore";
import { Button } from "@/components/ui/button";
import { MockApiMeter } from "./MockApiMeter";

const PlanCard = ({
  plan,
  current,
  count,
  countFailed,
}: {
  plan: Plan;
  current: boolean;
  count: number | null;
  countFailed: boolean;
}) => {
  const id = `plan-${plan.id.toLowerCase()}`;
  const includes = [
    `${plan.limits.mock_apis.toLocaleString("en-US")} Mock APIs`,
    ...perMockApi(plan).map((limit) => `${limit} per Mock API`),
  ];

  return (
    <li
      aria-labelledby={id}
      className={`flex flex-col rounded-xl border bg-white p-5 shadow-sm ${
        current ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={id} className="font-semibold text-slate-900">
          {plan.name}
        </h2>
        {current && (
          <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-medium text-white">
            Your plan
          </span>
        )}
      </div>
      <p className="mt-3 flex items-baseline gap-1">
        <span className="text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
          {formatPrice(plan)}
        </span>
        <span className="text-sm text-slate-500">per month</span>
      </p>
      <ul className="mt-5 flex-1 space-y-2.5 text-sm text-slate-700">
        {includes.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check
              size={16}
              className="mt-0.5 shrink-0 text-emerald-600"
              aria-hidden
            />
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-6 border-t border-slate-100 pt-4">
        {current ? (
          <MockApiMeter count={count} failed={countFailed} />
        ) : (
          <p className="text-sm text-slate-500">
            {plan.price_usd > 0 ? "Not on sale yet" : "Included for everyone"}
          </p>
        )}
      </div>
    </li>
  );
};

/** The person's plan, and what each plan includes. */
export const BillingPage = () => {
  const { plan, plans, failed, load } = usePlanStore();
  const [count, setCount] = useState<number | null>(null);
  const [countFailed, setCountFailed] = useState(false);

  useEffect(() => {
    listMockApis()
      .then((mockApis) => setCount(mockApis.length))
      .catch(() => setCountFailed(true));
  }, []);

  let body;
  if (plans.length > 0) {
    body = (
      <ul aria-label="Plans" className="grid gap-4 md:grid-cols-3">
        {plans.map((each) => (
          <PlanCard
            key={each.id}
            plan={each}
            current={each.id === plan?.id}
            count={count}
            countFailed={countFailed}
          />
        ))}
      </ul>
    );
  } else if (failed) {
    body = (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
      >
        Couldn&apos;t load the plans.
        <Button variant="outline" size="sm" onClick={load}>
          Try again
        </Button>
      </div>
    );
  } else {
    body = (
      <div
        aria-label="Loading plans"
        className="grid gap-4 md:grid-cols-3"
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-72 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Billing
        </h1>
        <p className="mt-1 text-slate-500">
          Your plan, and what each plan includes.
        </p>
      </div>
      <p className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        <Info size={16} className="mt-0.5 shrink-0 text-sky-700" aria-hidden />
        Paid plans can&apos;t be bought in the app yet. Moving to a smaller
        plan never deletes anything.
      </p>
      {body}
    </div>
  );
};
