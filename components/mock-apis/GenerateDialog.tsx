import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MockApi, MockApiDraft, MockApiSettings } from "@/components/types";
import { createMockApi, mockApiUrl } from "@/utils/mockApis";
import { CopyButton } from "./CopyButton";
import { MockApiDetails } from "./MockApiDetails";
import { MockApiSettingsForm } from "./MockApiSettingsForm";

interface Props {
  draft: MockApiDraft;
  onClose(): void;
  /** Called once the popup is gone, to put the focus back. */
  onClosed(): void;
}

const ENDPOINTS = [
  ["GET", "", "List records. Page with _page and _limit, filter by column."],
  ["POST", "", "Create a record."],
  ["GET", "/{record_id}", "Get one record."],
  ["PUT", "/{record_id}", "Replace a record."],
  ["PATCH", "/{record_id}", "Change some columns of a record."],
  ["DELETE", "/{record_id}", "Delete a record."],
];

const sampleRequest = (mockApi: MockApi) => `fetch("${mockApiUrl(mockApi)}", {
  headers: { "x-api-key": "${mockApi.api_key}" },
})
  .then((res) => res.json())
  .then(({ data }) => console.log(data));`;

const Result = ({ mockApi }: { mockApi: MockApi }) => {
  const path = new URL(mockApiUrl(mockApi)).pathname;
  return (
    <>
      <MockApiDetails mockApi={mockApi} />
      <div className="min-w-0">
        <h3 className="text-sm text-gray-600">Endpoints</h3>
        <ul className="mt-1 space-y-2 text-sm">
          {ENDPOINTS.map(([method, suffix, description]) => (
            <li key={method + suffix}>
              <code className="break-all">
                <span className="font-semibold">{method}</span> {path}
                {suffix}
              </code>
              <span className="block text-gray-600">{description}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm text-gray-600">Sample request</h3>
          <CopyButton label="sample request" value={sampleRequest(mockApi)} />
        </div>
        <pre className="mt-1 whitespace-pre-wrap break-all rounded-md bg-gray-50 border border-gray-300 p-2 text-sm">
          <code>{sampleRequest(mockApi)}</code>
        </pre>
      </div>
    </>
  );
};

/** Asks for a name and Allowed Domains, then shows the new Mock API. */
export const GenerateDialog = ({ draft, onClose, onClosed }: Props) => {
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [mockApi, setMockApi] = useState<MockApi | null>(null);

  const create = async (settings: MockApiSettings) => {
    setBusy(true);
    setError("");
    try {
      setMockApi(await createMockApi(settings, draft));
    } catch (error: any) {
      setError(error.message);
    }
    setBusy(false);
  };

  return (
    // Closing while busy would hide the result.
    <Dialog open onOpenChange={() => !busy && onClose()}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          onClosed();
        }}
      >
        <DialogHeader className="min-w-0">
          <DialogTitle className="break-words pr-4 leading-normal">
            {mockApi ? `${mockApi.name} is ready` : "Generate your Mock API"}
          </DialogTitle>
          <DialogDescription>
            {mockApi
              ? "You can find these details again on the Services page."
              : "It starts with the sample records in your preview."}
          </DialogDescription>
        </DialogHeader>
        {mockApi ? (
          <Result mockApi={mockApi} />
        ) : (
          <MockApiSettingsForm
            initial={{ name: "", allowed_domains: ["*"] }}
            submitLabel="Generate"
            busyLabel="Generating..."
            busy={busy}
            error={error}
            onSubmit={create}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
