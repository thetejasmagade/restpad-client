"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Pause, Pencil, Play, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/mock-apis/ConfirmDialog";
import { CronJob, CronRun } from "@/components/types";
import {
  deleteCronJob,
  getCronJob,
  listCronRuns,
  runCronJob,
  updateCronJob,
} from "@/utils/cronJobs";
import { describeSchedule, formatTime, localTimezone, relativeTime } from "@/utils/cronSchedule";
import { JobBadge, RunBadge, runSummary } from "./RunStatus";

const Fact = ({ term, children }: { term: string; children: React.ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-xs font-medium text-slate-500">{term}</dt>
    <dd className="mt-1 break-words text-sm text-slate-900">{children}</dd>
  </div>
);

const triggerLabel = (run: CronRun) =>
  run.trigger === "manual" ? "Run by hand" : run.late ? "On schedule, late" : "On schedule";

const RunRow = ({ run }: { run: CronRun }) => (
  <li>
    <details className="group">
      <summary className="grid cursor-pointer list-none grid-cols-[1rem_7rem_1fr] items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-slate-50 sm:grid-cols-[1rem_9rem_7.5rem_1fr] [&::-webkit-details-marker]:hidden">
        <ChevronRight
          size={16}
          className="text-slate-400 transition-transform group-open:rotate-90 motion-reduce:transition-none"
          aria-hidden
        />
        <time dateTime={run.started_at} className="text-sm tabular-nums text-slate-700">
          {formatTime(run.started_at)}
        </time>
        <RunBadge run={run} />
        <span className="col-span-2 col-start-2 min-w-0 truncate text-sm text-slate-600 sm:col-span-1 sm:col-start-auto">
          {runSummary(run)}
          <span className="text-slate-400"> · {triggerLabel(run)}</span>
        </span>
      </summary>
      <div className="space-y-2 border-t border-slate-100 bg-slate-50 py-3 pl-11 pr-4 text-sm">
        {run.late && (
          <p className="text-slate-600">
            Due at {formatTime(run.scheduled_for)}. It ran late, such as after the
            service had been asleep.
          </p>
        )}
        {run.error && <p className="text-red-700">{run.error}</p>}
        {run.response ? (
          <>
            <p className="text-xs font-medium text-slate-500">
              Start of the answer
            </p>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800">
              {run.response}
            </pre>
          </>
        ) : (
          run.finished_at && !run.error && <p className="text-slate-500">The answer had no body.</p>
        )}
      </div>
    </details>
  </li>
);

export const CronJobDetails = ({ id }: { id: string }) => {
  const router = useRouter();
  const [job, setJob] = useState<CronJob | null>(null);
  const [runs, setRuns] = useState<CronRun[] | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [pausing, setPausing] = useState(false);

  const load = async () => {
    setError("");
    try {
      const [job, runs] = await Promise.all([getCronJob(id), listCronRuns(id)]);
      setJob(job);
      setRuns(runs);
    } catch (error: any) {
      setError(error.message);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const runNow = async () => {
    if (!job) return;
    setRunning(true);
    try {
      const run = await runCronJob(job.id);
      setRuns((runs) => [run, ...(runs ?? [])].slice(0, 100));
      setJob({ ...job, last_run: run });
      if (run.ok) toast.success(`${job.name} ran: ${runSummary(run)}.`);
      else toast.error(`${job.name} failed: ${runSummary(run)}`);
    } catch (error: any) {
      toast.error(error.message);
    }
    setRunning(false);
  };

  const togglePaused = async () => {
    if (!job) return;
    setPausing(true);
    try {
      const changed = await updateCronJob(job.id, { enabled: !job.enabled });
      setJob(changed);
      toast.success(changed.enabled ? `${job.name} runs on schedule again.` : `${job.name} is paused.`);
    } catch (error: any) {
      toast.error(error.message);
    }
    setPausing(false);
  };

  const remove = async () => {
    if (!job) return;
    await deleteCronJob(job.id);
    toast.success(`${job.name} deleted.`);
    router.push("/app/cron-jobs");
  };

  const back = (
    <Link
      href="/app/cron-jobs"
      className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 underline-offset-4 hover:underline"
    >
      <ArrowLeft size={14} aria-hidden />
      Cron Jobs
    </Link>
  );

  if (error) {
    const missing = error.startsWith("There is no Cron Job");
    return (
      <section className="max-w-4xl">
        {back}
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          {!missing && (
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={load}>
              Try again
            </Button>
          )}
        </div>
      </section>
    );
  }

  if (!job || !runs) {
    return (
      <section className="max-w-4xl">
        {back}
        <p role="status" className="sr-only">
          Loading the Cron Job...
        </p>
        <div aria-hidden className="h-64 animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
      </section>
    );
  }

  return (
    <section className="max-w-4xl">
      {back}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-semibold text-slate-900">{job.name}</h1>
          <div className="mt-1">
            <JobBadge job={job} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={runNow} disabled={running}>
            <Zap size={14} className="mr-1.5" aria-hidden />
            {running ? "Running..." : "Run now"}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={togglePaused} disabled={pausing}>
            {job.enabled ? (
              <Pause size={14} className="mr-1.5" aria-hidden />
            ) : (
              <Play size={14} className="mr-1.5" aria-hidden />
            )}
            {job.enabled ? "Pause" : "Resume"}
          </Button>
          <Button type="button" variant="outline" size="sm" asChild>
            <Link href={`/app/cron-jobs/${job.id}/edit`}>
              <Pencil size={14} className="mr-1.5" aria-hidden />
              Edit
            </Link>
          </Button>
          <ConfirmDialog
            action="Delete"
            busyLabel="Deleting..."
            icon={Trash2}
            destructive
            title={`Delete ${job.name}?`}
            description="It stops running, and its run history is deleted too. This can't be undone."
            onConfirm={remove}
          />
        </div>
      </div>

      <dl className="grid gap-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
        <Fact term="Request">
          <span className="font-mono">
            <span className="text-slate-500">{job.method}</span> {job.url}
          </span>
          {Object.keys(job.headers).length > 0 && (
            <span className="mt-1 block text-xs text-slate-500">
              Headers: {Object.keys(job.headers).join(", ")}
            </span>
          )}
        </Fact>
        <Fact term="Schedule">
          {describeSchedule(job.schedule) || "Custom"}
          <span className="mt-1 block font-mono text-xs text-slate-500">
            {job.schedule} · {job.timezone}
          </span>
        </Fact>
        <Fact term="Next run">
          {job.enabled && job.next_run_at ? (
            <>
              {formatTime(job.next_run_at)}{" "}
              <span className="text-slate-500">({relativeTime(job.next_run_at)})</span>
              {job.timezone !== localTimezone() && (
                <span className="mt-1 block text-xs text-slate-500">
                  Your time. In {job.timezone}: {formatTime(job.next_run_at, job.timezone)}
                </span>
              )}
            </>
          ) : (
            "None while paused"
          )}
        </Fact>
        <Fact term="Created">{formatTime(job.created_at)}</Fact>
      </dl>

      <h2 className="mb-1 mt-8 text-base font-semibold text-slate-900">
        Run history
      </h2>
      <p className="mb-3 text-sm text-slate-500">
        The newest 100 runs. A run succeeds when a 2xx answer comes back. Open one to see the answer.
      </p>
      {runs.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-600">
          No runs yet.{" "}
          {job.enabled && job.next_run_at
            ? `The first is ${relativeTime(job.next_run_at)}, or press Run now.`
            : "Press Run now to try it."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {runs.map((run) => (
            <RunRow key={run.id} run={run} />
          ))}
        </ul>
      )}
    </section>
  );
};

