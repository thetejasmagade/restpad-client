import { Landing } from "@/components/landing/Landing";
import "@/components/landing/landing.css";
import type { Metadata } from "next";
import localFont from "next/font/local";

// Familjen Grotesk, SIL Open Font License: see fonts/FamiljenGrotesk-OFL.txt.
const display = localFont({
  src: "./fonts/FamiljenGrotesk.woff2",
  weight: "400 700",
  display: "swap",
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "RestPad.io: one account for your project's backend",
  description:
    "Start with Mock APIs: choose columns and call a hosted REST API with sample records, an API Key and Allowed Domains. Object Storage, Cron Jobs and a Load Balancer are planned.",
};

export default function Home() {
  return (
    <div className={display.variable}>
      <Landing />
    </div>
  );
}
