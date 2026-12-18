import { apiHandler } from "./apiHandler";

export type UsageDay = {
  /** Such as 2026-12-18, in UTC. */
  day: string;
  calls: number;
  errors: number;
};

export type MockApiUsage = {
  id: string;
  name: string;
  column_count: number;
  record_count: number;
  calls_today: number;
  /** Over the whole report, today included. */
  calls: number;
  errors: number;
};

export type UsageReport = {
  /** Every day of the report, oldest first, all Mock APIs added together. */
  days: UsageDay[];
  /** Most called first. */
  mock_apis: MockApiUsage[];
};

/** Only calls with the right API Key from an Allowed Domain are counted. */
export const getUsage = async (): Promise<UsageReport> =>
  (await apiHandler("usage")).data;

export const formatNumber = (n: number) => n.toLocaleString("en-US");

/** "Dec 18" for 2026-12-18. Days are UTC, so they're shown as UTC. */
export const formatDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** Round axis steps (1, 2 or 5 times a power of ten) that reach max. */
export const niceTicks = (max: number, count = 4): number[] => {
  if (max <= 0) return [0, 1];
  const rough = max / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  // Calls are whole numbers, so a step is never below 1.
  const step = Math.max(
    1,
    [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? power * 10
  );
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return ticks;
};
