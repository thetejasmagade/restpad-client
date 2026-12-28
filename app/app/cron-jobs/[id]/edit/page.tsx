import { EditCronJob } from "@/components/cron-jobs/CronJobPages";

export default function EditCronJobPage({ params }: { params: { id: string } }) {
    return <EditCronJob id={params.id} />;
}
