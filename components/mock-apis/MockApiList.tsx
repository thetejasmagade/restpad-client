"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MockApi } from "@/components/types";
import { deleteMockApi, listMockApis, regenerateApiKey } from "@/utils/mockApis";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditDialog } from "./EditDialog";
import { MockApiDetails } from "./MockApiDetails";
import { MockApiUsage } from "./MockApiUsage";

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
      <h2
        ref={heading}
        tabIndex={-1}
        className="mb-3 font-semibold text-lg outline-none"
      >
        Your Mock APIs
      </h2>
      {error ? (
        <div role="alert">
          <p className="mb-3 text-sm text-red-600">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      ) : !mockApis ? (
        <p role="status" className="text-sm text-gray-600">
          Loading your Mock APIs...
        </p>
      ) : mockApis.length === 0 ? (
        <p className="text-sm text-gray-600">
          <span>You don&apos;t have any Mock APIs yet.</span>{" "}
          <Link href="/app/api-builder" className="text-blue-800 underline">
            Generate one in the API Builder
          </Link>
        </p>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {mockApis.map((mockApi) => (
            <article
              key={mockApi.id}
              aria-labelledby={`${mockApi.id}_name`}
              className="min-w-0 rounded-md border border-gray-300 p-4"
            >
              <h3
                id={`${mockApi.id}_name`}
                className="mb-3 break-words font-semibold"
              >
                {mockApi.name}
              </h3>
              <MockApiDetails mockApi={mockApi} />
              <details className="mt-3">
                <summary className="cursor-pointer text-sm">
                  Endpoints and sample request
                </summary>
                <div className="mt-3 space-y-4">
                  <MockApiUsage mockApi={mockApi} />
                </div>
              </details>
              <div className="mt-4 flex flex-wrap gap-2">
                <EditDialog mockApi={mockApi} onSaved={replace} />
                <ConfirmDialog
                  action="Regenerate key"
                  busyLabel="Regenerating..."
                  title={`Regenerate the API Key of ${mockApi.name}?`}
                  description="The current key stops working immediately. Every app that uses it needs the new one."
                  onConfirm={() => regenerateKey(mockApi)}
                />
                <ConfirmDialog
                  action="Delete"
                  busyLabel="Deleting..."
                  title={`Delete ${mockApi.name}?`}
                  description="This deletes the Mock API and all its records. It can't be undone."
                  onConfirm={() => remove(mockApi)}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
