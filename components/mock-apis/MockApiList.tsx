"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { ChevronRight, Layers, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MockApi } from "@/components/types";
import { deleteMockApi, listMockApis, regenerateApiKey } from "@/utils/mockApis";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditDialog } from "./EditDialog";
import { MockApiDetails } from "./MockApiDetails";
import { MockApiUsage } from "./MockApiUsage";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** For example "12 records · 3 columns · Created Dec 10, 2026". */
/** Endpoints and samples, built only once opened: most visits never open
 * them, and the samples load a syntax highlighter. */
const UsageDetails = ({ mockApi }: { mockApi: MockApi }) => {
  const [opened, setOpened] = useState(false);
  return (
    <details
      className="group border-t border-slate-100"
      onToggle={(e) => e.currentTarget.open && setOpened(true)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          size={16}
          className="transition-transform group-open:rotate-90"
          aria-hidden
        />
        Endpoints and sample request
      </summary>
      <div className="space-y-4 px-5 pb-5 pt-1">
        {opened && <MockApiUsage mockApi={mockApi} />}
      </div>
    </details>
  );
};

const summary = ({ record_count, columns, created_at }: MockApi) =>
  [
    plural(record_count, "record"),
    plural(columns.length, "column"),
    `Created ${new Date(created_at).toLocaleDateString(undefined, {
      dateStyle: "medium",
    })}`,
  ].join(" · ");

export const MockApiList = () => {
  // null until they have loaded.
  const [mockApis, setMockApis] = useState<MockApi[] | null>(null);
  const [error, setError] = useState<string>("");
  const heading = useRef<HTMLHeadingElement>(null);

  const load = async () => {
    setError("");
    try {
      setMockApis(await listMockApis());
    } catch (error: any) {
      setError(error.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const replace = (changed: MockApi) =>
    setMockApis(
      (current) =>
        current &&
        current.map((mockApi) => (mockApi.id === changed.id ? changed : mockApi))
    );

  const regenerateKey = async ({ id, name }: MockApi) => {
    replace(await regenerateApiKey(id));
    toast.success(`${name} has a new API Key.`);
  };

  const remove = async ({ id, name }: MockApi) => {
    await deleteMockApi(id);
    // The button that had the focus goes away with its Mock API.
    flushSync(() =>
      setMockApis(
        (current) => current && current.filter((mockApi) => mockApi.id !== id)
      )
    );
    heading.current?.focus();
    toast.success(`${name} deleted.`);
  };

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            ref={heading}
            tabIndex={-1}
            className="text-xl font-semibold text-slate-900 outline-none"
          >
            Your Mock APIs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Call these from your app with their URL and API Key.
          </p>
        </div>
        {mockApis && mockApis.length > 0 && (
          <Button asChild size="sm">
            <Link href="/app/api-builder">
              <Plus size={16} className="mr-1.5" aria-hidden />
              New Mock API
            </Link>
          </Button>
        )}
      </div>
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <p className="mb-3 text-sm text-red-700">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      ) : !mockApis ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <p role="status" className="sr-only">
            Loading your Mock APIs...
          </p>
          {[0, 1].map((i) => (
            <div
              key={i}
              aria-hidden
              className="h-72 animate-pulse rounded-lg border border-slate-200 bg-slate-50"
            />
          ))}
        </div>
      ) : mockApis.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-slate-300 px-6 py-14 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Layers size={22} aria-hidden />
          </span>
          <p className="text-sm text-slate-600">
            <span className="block font-medium text-slate-900">
              You don&apos;t have any Mock APIs yet.
            </span>{" "}
            <Link
              href="/app/api-builder"
              className="mt-2 inline-block font-medium text-blue-700 underline-offset-4 hover:underline"
            >
              Generate one in the API Builder
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          {mockApis.map((mockApi) => (
            <article
              key={mockApi.id}
              aria-labelledby={`${mockApi.id}_name`}
              className="min-w-0 rounded-lg border border-slate-200 bg-white shadow-sm"
            >
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div className="min-w-0">
                  <h3
                    id={`${mockApi.id}_name`}
                    className="break-words text-base font-semibold text-slate-900"
                  >
                    {mockApi.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {summary(mockApi)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <EditDialog mockApi={mockApi} onSaved={replace} />
                  <ConfirmDialog
                    action="Regenerate key"
                    busyLabel="Regenerating..."
                    icon={RefreshCw}
                    title={`Regenerate the API Key of ${mockApi.name}?`}
                    description="The current key stops working immediately. Every app that uses it needs the new one."
                    onConfirm={() => regenerateKey(mockApi)}
                  />
                  <ConfirmDialog
                    action="Delete"
                    busyLabel="Deleting..."
                    icon={Trash2}
                    destructive
                    title={`Delete ${mockApi.name}?`}
                    description="This deletes the Mock API and all its records. It can't be undone."
                    onConfirm={() => remove(mockApi)}
                  />
                </div>
              </header>
              <div className="px-5 py-4">
                <MockApiDetails mockApi={mockApi} />
              </div>
              <UsageDetails mockApi={mockApi} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
