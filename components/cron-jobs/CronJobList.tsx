"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CronJob, CronLimits } from "@/components/types";
import { getCronLimits, listCronJobs } from "@/utils/cronJobs";
import { describeSchedule, formatTime, relativeTime } from "@/utils/cronSchedule";
import { JobBadge } from "./RunStatus";

/** How many of the plan's Cron Jobs are in use. */
const Meter = ({ limits, count }: { limits: CronLimits; count: number }) => {
  const full = count >= limits.jobs;
  return (
    <div className="w-full max-w-xs">
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-medium text-slate-700">Cron Jobs</span>
        <span className="tabular-nums text-slate-500">
          {count} of {limits.jobs}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Cron Jobs used"
        aria-valuemin={0}
        aria-valuemax={limits.jobs}
        aria-valuenow={count}
        className="h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full ${full ? "bg-red-500" : "bg-emerald-500"}`}
          style={{ width: `${(Math.min(count, limits.jobs) / limits.jobs) * 100}%` }}
        />
      </div>
    </div>
  );
};

const nextRun = (job: CronJob) =>
  !job.enabled || !job.next_run_at ? "—" : (
    <time dateTime={job.next_run_at} title={formatTime(job.next_run_at)}>
      {relativeTime(job.next_run_at)}
    </time>
  );

export const CronJobList = () => {
  const [jobs, setJobs] = useState<CronJob[] | null>(null);
  const [limits, setLimits] = useState<CronLimits | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const [jobs, limits] = await Promise.all([listCronJobs(), getCronLimits()]);
      setJobs(jobs);
      setLimits(limits);
    } catch (error: any) {
      setError(error.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const full = !!jobs && !!limits && jobs.length >= limits.jobs;

  return (
    <section className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Your Cron Jobs</h1>
          <p className="mt-1 text-sm text-slate-500">
            Each one calls a URL on the schedule you set.
          </p>
        </div>
        {jobs && jobs.length > 0 && (
          full ? (
            <p className="text-sm text-slate-600">
              Your plan allows {limits!.jobs}. Delete one to add another.
            </p>
          ) : (
            <Button asChild size="sm">
              <Link href="/app/cron-jobs/new">
                <Plus size={16} className="mr-1.5" aria-hidden />
                New Cron Job
              </Link>
            </Button>
          )
        )}
      </div>

      {error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="mb-3 text-sm text-red-700">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      ) : !jobs || !limits ? (
        <div>
          <p role="status" className="sr-only">
            Loading your Cron Jobs...
          </p>
          <div aria-hidden className="h-48 animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-slate-300 px-6 py-14 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Clock size={22} aria-hidden />
          </span>
          <p className="font-medium text-slate-900">You don&apos;t have any Cron Jobs yet.</p>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            A Cron Job calls a URL for you on a schedule, such as every hour, to
            keep a server awake or start a task.
          </p>
          <Button asChild size="sm" className="mt-5">
            <Link href="/app/cron-jobs/new">
              <Plus size={16} className="mr-1.5" aria-hidden />
              New Cron Job
            </Link>
          </Button>
        </div>
      ) : (
        <>
          {/* Phones get a card per job, so nothing hides off the side. */}
          <ul className="space-y-3 sm:hidden">
            {jobs.map((job) => (
              <li key={job.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <Link
                  href={`/app/cron-jobs/${job.id}`}
                  className="font-medium text-slate-900 underline-offset-4 hover:underline"
                >
                  {job.name}
                </Link>
                <p className="truncate font-mono text-xs text-slate-500">
                  <span className="text-slate-400">{job.method}</span> {job.url}
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  {describeSchedule(job.schedule) || job.schedule}
                  {job.timezone !== "UTC" && <span className="text-slate-500"> · {job.timezone}</span>}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <span>
                    <JobBadge job={job} />
                    {job.last_run && (
                      <span className="text-xs text-slate-500"> {relativeTime(job.last_run.started_at)}</span>
                    )}
                  </span>
                  {job.enabled && job.next_run_at && (
                    <span className="text-xs text-slate-500">Next {nextRun(job)}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm sm:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Name</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Schedule</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Last run</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Next run</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="max-w-[18rem] px-4 py-3">
                      <Link
                        href={`/app/cron-jobs/${job.id}`}
                        className="font-medium text-slate-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                      >
                        {job.name}
                      </Link>
                      <p className="truncate font-mono text-xs text-slate-500" title={job.url}>
                        <span className="text-slate-400">{job.method}</span> {job.url}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {describeSchedule(job.schedule) || (
                        <span className="font-mono">{job.schedule}</span>
                      )}
                      {job.timezone !== "UTC" && (
                        <span className="block text-xs text-slate-500">{job.timezone}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <JobBadge job={job} />
                      {job.last_run && (
                        <span className="block text-xs text-slate-500">
                          {relativeTime(job.last_run.started_at)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{nextRun(job)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6">
            <Meter limits={limits} count={jobs.length} />
          </div>
        </>
      )}
    </section>
  );
};
