"use client";
import { usePlanStore } from "@/store/usePlanStore";

/** How many of the plan's Mock APIs are in use. count is null while loading. */
export const MockApiMeter = ({
  count,
  failed = false,
}: {
  count: number | null;
  failed?: boolean;
}) => {
  const plan = usePlanStore((state) => state.plan);
  const max = plan?.limits.mock_apis;
  const known = count !== null && max !== undefined;
  // After a move to a smaller plan, someone can have more than it allows.
  const full = known && count >= max;

  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-medium text-slate-700">Mock APIs</span>
        <span className="tabular-nums text-slate-500">
          {failed ? "Couldn't load" : known ? `${count} of ${max}` : "–"}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Mock APIs used"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={known ? count : undefined}
        className="h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full transition-all ${
            full ? "bg-red-500" : "bg-emerald-500"
          }`}
          style={{ width: known ? `${(Math.min(count, max) / max) * 100}%` : 0 }}
        />
      </div>
    </div>
  );
};
