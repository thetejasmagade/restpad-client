import { CheckCircle2, CircleDashed, Loader2, PauseCircle, XCircle } from "lucide-react";
import { CronJob, CronRun } from "@/components/types";

/** For example "200 OK in 140 ms", or why it failed. */
export const runSummary = (run: CronRun): string => {
  if (run.finished_at === null) return "Running…";
  const took = run.duration_ms === null ? "" : ` in ${run.duration_ms.toLocaleString()} ms`;
  if (run.ok) return `${run.status_code}${took}`;
  if (run.error) return run.error;
  return `${run.status_code}${took}`;
};

/** A run's outcome as an icon and a word, never by colour alone. */
export const RunBadge = ({ run }: { run: CronRun }) => {
  if (run.finished_at === null)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
        <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden />
        Running
      </span>
    );
  return run.ok ? (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
      <CheckCircle2 size={16} aria-hidden />
      Succeeded
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700">
      <XCircle size={16} aria-hidden />
      Failed
    </span>
  );
};

/** The job as a whole: paused, never run, or its last run. */
export const JobBadge = ({ job }: { job: CronJob }) => {
  if (!job.enabled)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
        <PauseCircle size={16} aria-hidden />
        Paused
      </span>
    );
  if (!job.last_run)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
        <CircleDashed size={16} aria-hidden />
        Not run yet
      </span>
    );
  return <RunBadge run={job.last_run} />;
};
