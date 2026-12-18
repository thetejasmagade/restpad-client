"use client";
import { KeyboardEvent, useState } from "react";
import { formatDay, formatNumber, niceTicks, UsageDay } from "@/utils/usage";

const plural = (n: number, word: string) =>
  `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;

const describe = ({ day, calls, errors }: UsageDay, isToday: boolean) =>
  `${isToday ? "Today" : formatDay(day)}: ${plural(calls, "call")}, ${plural(errors, "error")}`;

/** Calls per day as columns: one series, so no legend. The same numbers are in
 * the table below it. */
export const CallsChart = ({ days }: { days: UsageDay[] }) => {
  const [active, setActive] = useState<number | null>(null);
  const ticks = niceTicks(Math.max(...days.map((d) => d.calls), 0));
  const top = ticks[ticks.length - 1];
  const last = days.length - 1;
  const empty = days.every((d) => d.calls === 0);
  // The first, middle and last day, so the axis never crowds.
  const labelled = [0, Math.floor(last / 2), last];

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      Home: -Infinity,
      End: Infinity,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((current) =>
      Math.min(last, Math.max(0, (current ?? last) + moves[event.key]))
    );
  };

  const shown = active === null ? null : days[active];

  return (
    <div className="flex gap-3">
      {/* Y axis */}
      <div
        aria-hidden
        className="relative h-48 w-10 shrink-0 text-right text-xs tabular-nums text-slate-500"
      >
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 translate-y-1/2"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {formatNumber(tick)}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div
          role="group"
          aria-label="Calls per day for the last 30 days. Use the arrow keys to read each day."
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((current) => current ?? last)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="relative h-48 rounded outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-4"
        >
          {/* Gridlines */}
          {ticks.map((tick) => (
            <div
              key={tick}
              aria-hidden
              className="absolute inset-x-0 border-t border-slate-200"
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}

          {/* Columns: each day's whole slot is its hover target. */}
          <div aria-hidden className="absolute inset-0 flex items-end gap-[2px]">
            {days.map((day, i) => (
              <div
                key={day.day}
                onPointerEnter={() => setActive(i)}
                className="flex h-full flex-1 items-end justify-center"
              >
                <div
                  className={`w-full max-w-[24px] rounded-t bg-[#0284c7] transition-opacity ${
                    active !== null && active !== i ? "opacity-60" : ""
                  }`}
                  style={{ height: `${(day.calls / top) * 100}%` }}
                />
              </div>
            ))}
          </div>

          {empty && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-500">
              No calls in the last 30 days yet.
            </p>
          )}

          {shown && (
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-full z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-md"
              style={{
                // Kept inside the plot at both ends.
                left: `clamp(4rem, ${((active! + 0.5) / days.length) * 100}%, calc(100% - 4rem))`,
              }}
            >
              <p className="font-semibold tabular-nums text-slate-900">
                {plural(shown.calls, "call")}
              </p>
              <p className="text-slate-500">
                {active === last ? "Today" : formatDay(shown.day)}
                {" · "}
                {plural(shown.errors, "error")}
              </p>
            </div>
          )}
          <p aria-live="polite" className="sr-only">
            {shown ? describe(shown, active === last) : ""}
          </p>
        </div>

        {/* X axis */}
        <div aria-hidden className="relative mt-2 h-4 text-xs text-slate-500">
          {labelled.map((i) => (
            <span
              key={i}
              className={`absolute ${
                i === 0 ? "left-0" : i === last ? "right-0" : "-translate-x-1/2"
              }`}
              style={
                i !== 0 && i !== last
                  ? { left: `${((i + 0.5) / days.length) * 100}%` }
                  : undefined
              }
            >
              {i === last ? "Today" : formatDay(days[i].day)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
