"use client";
import { FormEvent, useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CronJob, CronJobInput, CronLimits, CronMethod } from "@/components/types";
import { previewSchedule } from "@/utils/cronJobs";
import {
  PRESETS,
  describeSchedule,
  formatTime,
  localTimezone,
  timezones,
} from "@/utils/cronSchedule";

const METHODS: CronMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"];
const WITHOUT_BODY: CronMethod[] = ["GET", "HEAD"];

export const selectClass =
  "h-9 w-full rounded-md border-2 border-input bg-white px-2 text-sm shadow-sm focus:border-blue-800 focus:outline-none";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-800";
const hintClass = "mt-1.5 text-xs text-slate-500";

interface HeaderRow {
  key: number;
  name: string;
  value: string;
}

interface Props {
  /** The job being changed, or none for a new one. */
  job?: CronJob;
  limits: CronLimits | null;
  submitLabel: string;
  busyLabel: string;
  cancelHref: string;
  /** Rejects with a message to show above the button. */
  onSubmit(input: CronJobInput): Promise<void>;
}

const planName = (plan: CronLimits["plan"]) =>
  plan.charAt(0) + plan.slice(1).toLowerCase();

/** The next runs of a schedule, asked of the service a moment after typing stops. */
const useNextRuns = (schedule: string, timezone: string) => {
  const [state, setState] = useState<{ runs: string[]; error: string }>({
    runs: [],
    error: "",
  });
  useEffect(() => {
    if (!schedule.trim()) {
      setState({ runs: [], error: "" });
      return;
    }
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const { next_runs } = await previewSchedule(schedule, timezone);
        if (current) setState({ runs: next_runs, error: "" });
      } catch (error: any) {
        if (current) setState({ runs: [], error: error.message });
      }
    }, 400);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [schedule, timezone]);
  return state;
};

export const CronJobForm = ({ job, limits, ...props }: Props) => {
  const id = useId();
  const [name, setName] = useState(job?.name ?? "");
  const [url, setUrl] = useState(job?.url ?? "");
  const [method, setMethod] = useState<CronMethod>(job?.method ?? "GET");
  const [schedule, setSchedule] = useState(job?.schedule ?? "");
  const [timezone, setTimezone] = useState(job?.timezone ?? localTimezone());
  const [body, setBody] = useState(job?.body ?? "");
  const [enabled, setEnabled] = useState(job?.enabled ?? true);
  const [headers, setHeaders] = useState<HeaderRow[]>(
    Object.entries(job?.headers ?? {}).map(([name, value], key) => ({ key, name, value }))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // A new job starts on the most frequent preset the plan allows.
  useEffect(() => {
    if (job || schedule || !limits) return;
    const first = PRESETS.find(({ minutes }) => minutes >= limits.min_interval_minutes);
    if (first) setSchedule(first.schedule);
  }, [job, schedule, limits]);

  const zones = useMemo(() => {
    const all = timezones();
    return all.includes(timezone) ? all : [timezone, ...all];
  }, [timezone]);
  const description = describeSchedule(schedule);
  const next = useNextRuns(schedule, timezone);
  const hasBody = !WITHOUT_BODY.includes(method);

  const setHeader = (key: number, change: Partial<HeaderRow>) =>
    setHeaders((rows) => rows.map((row) => (row.key === key ? { ...row, ...change } : row)));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await props.onSubmit({
        name: name.trim(),
        url: url.trim(),
        method,
        headers: Object.fromEntries(
          headers
            .filter((row) => row.name.trim())
            .map((row) => [row.name.trim(), row.value])
        ),
        body: hasBody && body ? body : null,
        schedule: schedule.trim(),
        timezone,
        enabled,
      });
    } catch (error: any) {
      setError(error.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-7" noValidate>
      {/* One column up to wide screens, then the request beside its schedule. */}
      <div className="grid max-w-2xl gap-x-12 gap-y-7 xl:max-w-none xl:grid-cols-2">
        <div className="min-w-0 space-y-7">
          <div>
            <label htmlFor={`${id}-name`} className={labelClass}>
              Name
            </label>
            <Input
              id={`${id}-name`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
              placeholder="Keep my API awake"
            />
          </div>

          <fieldset>
            <legend className={labelClass}>Request</legend>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="sm:w-32">
                <label htmlFor={`${id}-method`} className="sr-only">
                  Method
                </label>
                <select
                  id={`${id}-method`}
                  value={method}
                  onChange={(e) => setMethod(e.target.value as CronMethod)}
                  className={selectClass}
                >
                  {METHODS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="min-w-0 flex-1">
                <label htmlFor={`${id}-url`} className="sr-only">
                  URL
                </label>
                <Input
                  id={`${id}-url`}
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                  placeholder="https://example.com/health"
                  className="font-mono"
                />
              </div>
            </div>
            <p className={hintClass}>
              A public http or https address. Redirects aren&apos;t followed, and a
              call gives up after 10 seconds.
            </p>
          </fieldset>

          <fieldset>
            <legend className={labelClass}>Headers</legend>
            {headers.length === 0 && (
              <p className="mb-2 text-sm text-slate-500">
                None. Add one to send a token, such as Authorization.
              </p>
            )}
            <ul className="space-y-2">
              {headers.map((row, i) => (
                <li key={row.key} className="flex gap-2">
                  <Input
                    aria-label={`Header ${i + 1} name`}
                    value={row.name}
                    onChange={(e) => setHeader(row.key, { name: e.target.value })}
                    placeholder="Authorization"
                    className="w-2/5 font-mono"
                  />
                  <Input
                    aria-label={`Header ${i + 1} value`}
                    value={row.value}
                    onChange={(e) => setHeader(row.key, { value: e.target.value })}
                    placeholder="Bearer …"
                    className="flex-1 font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Remove header ${i + 1}`}
                    onClick={() => setHeaders((rows) => rows.filter((r) => r.key !== row.key))}
                  >
                    <X size={16} aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() =>
                setHeaders((rows) => [
                  ...rows,
                  { key: Math.max(-1, ...rows.map((r) => r.key)) + 1, name: "", value: "" },
                ])
              }
            >
              <Plus size={14} className="mr-1.5" aria-hidden />
              Add header
            </Button>
            <p className={hintClass}>
              Header values are kept as you type them, and shown to you only.
            </p>
          </fieldset>

          {hasBody && (
            <div>
              <label htmlFor={`${id}-body`} className={labelClass}>
                Body
              </label>
              <textarea
                id={`${id}-body`}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                maxLength={10_000}
                spellCheck={false}
                placeholder='{"ping": true}'
                className="w-full rounded-md border-2 border-input px-3 py-2 font-mono text-sm shadow-sm focus:border-blue-800 focus:outline-none"
              />
              <p className={hintClass}>Sent as it is. Add a Content-Type header to say what it is.</p>
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-7">
          <fieldset>
            <legend className={labelClass}>Schedule</legend>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Common schedules">
              {PRESETS.map((preset) => {
                const allowed = !limits || preset.minutes >= limits.min_interval_minutes;
                const chosen = schedule.trim() === preset.schedule;
                return (
                  <button
                    key={preset.schedule}
                    type="button"
                    disabled={!allowed}
                    aria-pressed={chosen}
                    onClick={() => setSchedule(preset.schedule)}
                    className={`rounded-full px-3 py-1.5 text-sm ring-1 ring-inset transition-colors disabled:cursor-not-allowed disabled:text-slate-400 disabled:ring-slate-200 ${
                      chosen
                        ? "bg-[#2a4680] text-white ring-[#2a4680]"
                        : "text-slate-700 ring-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            {limits && (
              <p className={hintClass}>
                On the {planName(limits.plan)} plan a Cron Job runs at most once every{" "}
                {limits.min_interval_minutes === 1
                  ? "minute"
                  : `${limits.min_interval_minutes} minutes`}
                .
              </p>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-schedule`} className="mb-1.5 block text-sm text-slate-700">
                  Cron expression
                </label>
                <Input
                  id={`${id}-schedule`}
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  required
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="*/15 * * * *"
                  aria-describedby={`${id}-schedule-help`}
                  className="font-mono"
                />
                <p id={`${id}-schedule-help`} className={hintClass}>
                  Minute, hour, day of the month, month, day of the week.
                </p>
              </div>
              <div>
                <label htmlFor={`${id}-timezone`} className="mb-1.5 block text-sm text-slate-700">
                  Time zone
                </label>
                <select
                  id={`${id}-timezone`}
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className={selectClass}
                >
                  {zones.map((zone) => (
                    <option key={zone}>{zone}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 rounded-md bg-slate-50 px-4 py-3 text-sm" aria-live="polite">
              {next.error ? (
                <p className="text-red-700">{next.error}</p>
              ) : (
                <>
                  <p className="font-medium text-slate-900">
                    {description || "Choose a schedule"}
                    {description && timezone !== "UTC" && (
                      <span className="font-normal text-slate-500"> ({timezone})</span>
                    )}
                  </p>
                  {next.runs.length > 0 && (
                    <p className="mt-1 text-slate-600">
                      Next runs, in your time: {next.runs.map((run) => formatTime(run)).join(" · ")}
                    </p>
                  )}
                </>
              )}
            </div>
          </fieldset>

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#2a4680]"
            />
            <span>
              <span className="font-medium text-slate-900">Run on schedule</span>
              <span className="block text-slate-500">
                Turn this off to pause it. You can still run it by hand.
              </span>
            </span>
          </label>
        </div>
      </div>

      <div>
        <p role="alert" className="mb-3 text-sm text-red-700">
          {error}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>
            {busy ? props.busyLabel : props.submitLabel}
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href={props.cancelHref}>Cancel</Link>
          </Button>
        </div>
      </div>
    </form>
  );
};
