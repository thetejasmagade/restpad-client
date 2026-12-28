"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CronJob, CronLimits } from "@/components/types";
import { createCronJob, getCronJob, getCronLimits, updateCronJob } from "@/utils/cronJobs";
import { CronJobForm } from "./CronJobForm";

const Back = ({ href, label }: { href: string; label: string }) => (
  <Link
    href={href}
    className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 underline-offset-4 hover:underline"
  >
    <ArrowLeft size={14} aria-hidden />
    {label}
  </Link>
);

const Failed = ({ message, retry }: { message: string; retry?: () => void }) => (
  <div role="alert" className="max-w-2xl rounded-lg border border-red-200 bg-red-50 p-4">
    <p className="text-sm text-red-700">{message}</p>
    {retry && (
      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={retry}>
        Try again
      </Button>
    )}
  </div>
);

const Loading = ({ label }: { label: string }) => (
  <>
    <p role="status" className="sr-only">
      {label}
    </p>
    <div aria-hidden className="h-96 max-w-2xl animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
  </>
);

export const NewCronJob = () => {
  const router = useRouter();
  const [limits, setLimits] = useState<CronLimits | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      setLimits(await getCronLimits());
    } catch (error: any) {
      setError(error.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const full = !!limits && limits.used >= limits.jobs;

  return (
    <section>
      <Back href="/app/cron-jobs" label="Cron Jobs" />
      <h1 className="mb-1 text-xl font-semibold text-slate-900">New Cron Job</h1>
      <p className="mb-6 text-sm text-slate-500">
        RestPad calls this URL for you on the schedule you set.
      </p>
      {error ? (
        <Failed message={error} retry={load} />
      ) : !limits ? (
        <Loading label="Loading your plan..." />
      ) : full ? (
        <Failed
          message={`Your plan allows ${limits.jobs} Cron Jobs, and you have ${limits.used}. Delete one to add another.`}
        />
      ) : (
        <CronJobForm
          limits={limits}
          submitLabel="Create Cron Job"
          busyLabel="Creating..."
          cancelHref="/app/cron-jobs"
          onSubmit={async (input) => {
            const job = await createCronJob(input);
            toast.success(`${job.name} created.`);
            router.push(`/app/cron-jobs/${job.id}`);
          }}
        />
      )}
    </section>
  );
};

export const EditCronJob = ({ id }: { id: string }) => {
  const router = useRouter();
  const [job, setJob] = useState<CronJob | null>(null);
  const [limits, setLimits] = useState<CronLimits | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const [job, limits] = await Promise.all([getCronJob(id), getCronLimits()]);
      setJob(job);
      setLimits(limits);
    } catch (error: any) {
      setError(error.message);
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const details = `/app/cron-jobs/${id}`;
  return (
    <section>
      <Back href={details} label={job?.name ?? "Back"} />
      <h1 className="mb-6 text-xl font-semibold text-slate-900">Edit Cron Job</h1>
      {error ? (
        <Failed
          message={error}
          retry={error.startsWith("There is no Cron Job") ? undefined : load}
        />
      ) : !job || !limits ? (
        <Loading label="Loading the Cron Job..." />
      ) : (
        <CronJobForm
          job={job}
          limits={limits}
          submitLabel="Save changes"
          busyLabel="Saving..."
          cancelHref={details}
          onSubmit={async (input) => {
            await updateCronJob(id, input);
            toast.success("Changes saved.");
            router.push(details);
          }}
        />
      )}
    </section>
  );
};
