import {
  Braces,
  Clock,
  HardDrive,
  Network,
  type LucideIcon,
} from "lucide-react";

export interface Service {
  id: string;
  name: string;
  /** One line on what it does, for the overview and search. */
  description: string;
  icon: LucideIcon;
  /** Where it lives. Planned services have no page yet. */
  href?: string;
}

/** Every service on the platform, live ones first. The sidebar, the
 * All services page and search all read this list. */
export const SERVICES: Service[] = [
  {
    id: "mock-apis",
    name: "Mock APIs",
    description:
      "Hosted REST APIs with sample records, built from the columns you choose.",
    icon: Braces,
    href: "/app/mock-apis",
  },
  {
    id: "cron-jobs",
    name: "Cron Jobs",
    description: "Call a URL on a schedule you set.",
    icon: Clock,
    // Live once the Cron Jobs service is deployed and the app knows its address.
    href: process.env.NEXT_PUBLIC_CRON_API_URL ? "/app/cron-jobs" : undefined,
  },
  {
    id: "object-storage",
    name: "Object Storage",
    description: "Store and serve files from buckets, with keys like S3.",
    icon: HardDrive,
  },
  {
    id: "load-balancer",
    name: "Load Balancer",
    description: "Spread traffic across your servers from one address.",
    icon: Network,
  },
];
