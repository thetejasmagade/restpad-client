import { CronJob, CronJobInput, CronLimits, CronRun } from "@/components/types";
import { apiHandler, RefusedError } from "./apiHandler";

/** The Cron Jobs service, a separate service from restpad-service. Unset
 * until it's deployed, and then Cron Jobs show as planned. */
export const CRON_API_URL = process.env.NEXT_PUBLIC_CRON_API_URL;

/** One request to the Cron Jobs service. Rejects with a message that can be
 * shown to the owner, who is sent to sign in if their session ended. */
const request = async (path: string, method: string, body?: unknown) => {
  if (!CRON_API_URL) throw new Error("Cron Jobs aren't available yet.");
  try {
    const answer = await apiHandler(
      path,
      { method, body: body === undefined ? undefined : JSON.stringify(body) },
      CRON_API_URL
    );
    return answer.data;
  } catch (error) {
    if (error instanceof RefusedError && error.status === 401) {
      window.location.assign("/auth");
    }
    throw error;
  }
};

export const listCronJobs = (): Promise<CronJob[]> => request("jobs", "GET");

export const getCronJob = (id: string): Promise<CronJob> =>
  request(`jobs/${encodeURIComponent(id)}`, "GET");

export const createCronJob = (job: CronJobInput): Promise<CronJob> =>
  request("jobs", "POST", job);

export const updateCronJob = (
  id: string,
  changes: Partial<CronJobInput>
): Promise<CronJob> => request(`jobs/${encodeURIComponent(id)}`, "PATCH", changes);

export const deleteCronJob = (id: string): Promise<void> =>
  request(`jobs/${encodeURIComponent(id)}`, "DELETE");

export const runCronJob = (id: string): Promise<CronRun> =>
  request(`jobs/${encodeURIComponent(id)}/run`, "POST");

export const listCronRuns = (id: string): Promise<CronRun[]> =>
  request(`jobs/${encodeURIComponent(id)}/runs`, "GET");

export const getCronLimits = (): Promise<CronLimits> => request("limits", "GET");

/** The service's tidied expression and its next 3 runs. */
export const previewSchedule = (
  expression: string,
  timezone: string
): Promise<{ schedule: string; next_runs: string[] }> =>
  request(
    `schedule?${new URLSearchParams({ expression, timezone })}`,
    "GET"
  );
