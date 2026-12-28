import { CronJobDetails } from "@/components/cron-jobs/CronJobDetails";

export default function CronJobPage({ params }: { params: { id: string } }) {
    return <CronJobDetails id={params.id} />;
}
