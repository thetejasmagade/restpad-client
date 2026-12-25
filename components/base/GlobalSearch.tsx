"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Braces,
  Clock,
  LayoutDashboard,
  BarChart3,
  Boxes,
  CreditCard,
  Plus,
  Search,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { MockApi } from "@/components/types";
import { listMockApis, mockApiUrl } from "@/utils/mockApis";
import { SHOW_MOCK_API_EVENT } from "@/components/mock-apis/events";
import { SERVICES } from "./services";

interface Entry {
  /** What the search matches against: the label and anything else useful. */
  value: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  href: string;
}

const PAGES: Entry[] = [
  { value: "dashboard home overview", label: "Dashboard", icon: LayoutDashboard, href: "/app" },
  { value: "all services", label: "All services", icon: Boxes, href: "/app/services" },
  { value: "mock apis list", label: "Mock APIs", icon: Braces, href: "/app/mock-apis" },
  { value: "new mock api api builder create generate", label: "New Mock API", hint: "API Builder", icon: Plus, href: "/app/mock-apis/new" },
  ...(process.env.NEXT_PUBLIC_CRON_API_URL
    ? [
        { value: "cron jobs schedule scheduled tasks timer ping", label: "Cron Jobs", icon: Clock, href: "/app/cron-jobs" },
        { value: "new cron job schedule create", label: "New Cron Job", icon: Plus, href: "/app/cron-jobs/new" },
      ]
    : []),
  { value: "usage calls requests traffic errors limits records", label: "Usage", hint: "Calls per day", icon: BarChart3, href: "/app/usage" },
  { value: "billing plans pricing upgrade free starter premium limits", label: "Billing", hint: "Plans", icon: CreditCard, href: "/app/billing" },
  { value: "profile settings password sign out account plan usage", label: "Profile and settings", icon: Settings, href: "/app/settings" },
];

// Planned services are findable too, and lead to the overview.
const UPCOMING: Entry[] = SERVICES.filter(({ href }) => !href).map(
  ({ name, description, icon }) => ({
    value: `${name} ${description}`,
    label: name,
    hint: "Coming soon",
    icon,
    href: "/app/services",
  })
);

const toEntry = (mockApi: MockApi): Entry => {
  const path = new URL(mockApiUrl(mockApi)).pathname;
  return {
    value: [mockApi.name, mockApi.id, path, ...mockApi.columns.map((c) => c.key)].join(" "),
    label: mockApi.name,
    hint: path,
    icon: Braces,
    href: `/app/mock-apis#mock-api-${mockApi.id}`,
  };
};

// Plain substring matching: cmdk's fuzzy default finds "people" in
// "Profile and settings".
const match = (value: string, search: string) =>
  value.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0;

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-900";

/** Ctrl+K (⌘K on a Mac) or the top bar's search box: find pages, services
 * and Mock APIs. */
export const GlobalSearch = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mockApis, setMockApis] = useState<MockApi[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl K");

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setShortcut("⌘K");
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((was) => !was);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fresh each time it opens, so new and deleted Mock APIs show up.
  useEffect(() => {
    if (!open) return;
    setFailed(false);
    listMockApis()
      .then(setMockApis)
      .catch(() => setFailed(true));
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
    // A hash change on the same page doesn't remount it, so tell the list.
    if (href.includes("#")) {
      setTimeout(() => window.dispatchEvent(new Event(SHOW_MOCK_API_EVENT)), 0);
    }
  };

  const group = (heading: string, entries: Entry[]) =>
    entries.length > 0 && (
      <Command.Group
        heading={heading}
        className="px-2 pb-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-slate-500"
      >
        {entries.map(({ value, label, hint, icon: Icon, href }) => (
          <Command.Item
            key={`${heading}-${href}-${label}`}
            value={value}
            onSelect={() => go(href)}
            className={itemClass}
          >
            <Icon size={16} className="shrink-0 text-slate-500" aria-hidden />
            <span className="truncate">{label}</span>
            {hint && (
              <span
                className={`ml-auto truncate pl-3 text-xs text-slate-500 ${
                  hint.startsWith("/") ? "font-mono" : ""
                }`}
              >
                {hint}
              </span>
            )}
          </Command.Item>
        ))}
      </Command.Group>
    );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        aria-keyshortcuts="Control+K Meta+K"
        className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-500 outline-none transition-colors hover:border-slate-300 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-slate-400 md:w-80"
      >
        <Search size={16} aria-hidden />
        <span className="hidden md:inline">Search pages and Mock APIs</span>
        <kbd className="ml-auto hidden rounded border border-slate-200 bg-slate-50 px-1.5 font-sans text-[11px] text-slate-500 md:inline">
          {shortcut}
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[15%] translate-y-0 gap-0 overflow-hidden p-0 data-[state=open]:slide-in-from-top-2 sm:max-w-xl">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <Command label="Search" filter={match} loop>
            <div className="flex items-center gap-2 border-b border-slate-200 px-4">
              <Search size={16} className="shrink-0 text-slate-400" aria-hidden />
              <Command.Input
                autoFocus
                placeholder="Search pages, services and Mock APIs"
                className="h-12 w-full bg-transparent pr-6 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
            <Command.List className="max-h-[min(24rem,60vh)] overflow-y-auto py-2">
              <Command.Empty className="px-4 py-8 text-center text-sm text-slate-500">
                Nothing matches that.
              </Command.Empty>
              {group("Pages", PAGES)}
              {mockApis && group("Mock APIs", mockApis.map(toEntry))}
              {group("Upcoming services", UPCOMING)}
            </Command.List>
            {(failed || !mockApis) && (
              <p
                role="status"
                className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500"
              >
                {failed
                  ? "Your Mock APIs couldn't be loaded, so only pages are shown."
                  : "Loading your Mock APIs..."}
              </p>
            )}
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
};
