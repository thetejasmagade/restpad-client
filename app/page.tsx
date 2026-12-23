import { Landing } from "@/components/landing/Landing";
import "@/components/landing/landing.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "RestPad.io: one account for your project's backend",
  description:
    "Start with Mock APIs: pick columns and call a hosted REST API with sample records, an API Key and Allowed Domains. Object Storage, Cron Jobs and a Load Balancer are planned.",
};

export default function Home() {
  return <Landing />;
}
