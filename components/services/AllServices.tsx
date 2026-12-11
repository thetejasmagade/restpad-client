import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SERVICES } from "@/components/base/services";

/** Every service on the platform: open a live one, or see what's coming. */
export const AllServices = () => (
  <div className="max-w-4xl space-y-6">
    <div>
      <h1 className="text-xl font-semibold text-slate-900">All services</h1>
      <p className="mt-1 text-sm text-slate-500">
        Everything you can run on RestPad, under one account.
      </p>
    </div>
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
      {SERVICES.map(({ id, name, description, icon: Icon, href }) => (
        <li key={id} className="flex items-center gap-4 px-5 py-4">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              href ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400"
            }`}
          >
            <Icon size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-slate-900">{name}</h2>
            <p className="text-sm text-slate-500">{description}</p>
          </div>
          {href ? (
            <Link
              href={href}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              Open<span className="sr-only"> {name}</span>
              <ArrowRight size={14} aria-hidden />
            </Link>
          ) : (
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
              Coming soon
            </span>
          )}
        </li>
      ))}
    </ul>
  </div>
);
