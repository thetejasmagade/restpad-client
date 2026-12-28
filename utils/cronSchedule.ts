import cronstrue from "cronstrue";

/** Common schedules, with the shortest gap between their runs. */
export const PRESETS = [
  { label: "Every minute", schedule: "* * * * *", minutes: 1 },
  { label: "Every 5 minutes", schedule: "*/5 * * * *", minutes: 5 },
  { label: "Every 15 minutes", schedule: "*/15 * * * *", minutes: 15 },
  { label: "Every hour", schedule: "0 * * * *", minutes: 60 },
  { label: "Every day at 9:00", schedule: "0 9 * * *", minutes: 24 * 60 },
  { label: "Every Monday at 9:00", schedule: "0 9 * * 1", minutes: 7 * 24 * 60 },
] as const;

/** For example "Every 15 minutes", or "" when the expression can't be read.
 * The service has the last word on whether it's valid. */
export const describeSchedule = (expression: string): string => {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) return "";
  try {
    return cronstrue.toString(expression.trim(), {
      use24HourTimeFormat: true,
      verbose: false,
    });
  } catch {
    return "";
  }
};

// Zones that were renamed. Browsers can still give the old names, such as
// Chrome's Asia/Calcutta, and people look for the new ones.
const RENAMED: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
};
const current = (zone: string) => RENAMED[zone] ?? zone;

/** The person's own time zone, or UTC when the browser doesn't say. */
export const localTimezone = (): string => {
  try {
    return current(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  } catch {
    return "UTC";
  }
};

/** Every IANA zone the browser knows, by current names, UTC first. */
export const timezones = (): string[] => {
  const supported = (Intl as { supportedValuesOf?(key: string): string[] })
    .supportedValuesOf?.("timeZone") ?? [localTimezone()];
  const zones = new Set(supported.map(current));
  zones.delete("UTC");
  return ["UTC", ...Array.from(zones).sort()];
};

/** For example "Dec 25, 16:45", in the person's own time unless another
 * zone is given, with the year if it isn't this one. */
export const formatTime = (iso: string, timeZone?: string): string => {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
};

/** For example "5 minutes ago" or "in 2 hours". */
export const relativeTime = (iso: string, now = Date.now()): string => {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const format = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return format.format(seconds, "second");
};
