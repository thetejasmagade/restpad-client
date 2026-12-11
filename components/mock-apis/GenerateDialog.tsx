import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MockApi, MockApiDraft, MockApiSettings } from "@/components/types";
import { createMockApi } from "@/utils/mockApis";
import { MockApiDetails } from "./MockApiDetails";
import { MockApiSettingsForm } from "./MockApiSettingsForm";
import { MockApiUsage } from "./MockApiUsage";
import { useBusyAction } from "./useBusyAction";

interface Props {
  draft: MockApiDraft;
  onClose(): void;
  /** Called once the popup is gone, to put the focus back. */
  onClosed(): void;
}

/** Two bursts from the bottom corners, over the popup. */
const celebrate = () => {
  const shared = {
    particleCount: 80,
    spread: 60,
    startVelocity: 55,
    // Above the popup and its overlay.
    zIndex: 1000,
    disableForReducedMotion: true,
  };
  // Loaded only when there's something to celebrate.
  import("canvas-confetti").then(({ default: confetti }) => {
    confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.9 } });
    confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.9 } });
  });
};

/** Asks for a name and Allowed Domains, then shows the new Mock API. */
export const GenerateDialog = ({ draft, onClose, onClosed }: Props) => {
  const { busy, error, run } = useBusyAction();
  const [mockApi, setMockApi] = useState<MockApi | null>(null);

  const create = (settings: MockApiSettings) =>
    run(async () => {
      setMockApi(await createMockApi(settings, draft));
      celebrate();
    });

  return (
    // Closing while busy would hide the result.
    <Dialog open onOpenChange={() => !busy && onClose()}>
      <DialogContent
        className={
          mockApi
            ? "flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
            : "max-h-[90dvh] overflow-y-auto"
        }
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          onClosed();
        }}
      >
        {mockApi ? (
          <Ready mockApi={mockApi} />
        ) : (
          <>
            <DialogHeader className="min-w-0">
              <DialogTitle className="break-words pr-4 leading-normal">
                Generate your Mock API
              </DialogTitle>
              <DialogDescription>
                It starts with the sample records in your preview.
              </DialogDescription>
            </DialogHeader>
            <MockApiSettingsForm
              initial={{ name: "", allowed_domains: ["*"] }}
              submitLabel="Generate"
              busyLabel="Generating..."
              busy={busy}
              error={error}
              onSubmit={create}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The new Mock API: a fixed header and footer around what can scroll. */
const Ready = ({ mockApi }: { mockApi: MockApi }) => (
  <>
    <DialogHeader className="min-w-0 border-b border-slate-200 px-6 pb-4 pt-6 text-left">
      <div className="flex items-start gap-3 pr-6">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200">
          <CheckCircle2 size={22} aria-hidden />
        </span>
        <div className="min-w-0 space-y-1">
          <DialogTitle className="break-words leading-normal">
            {mockApi.name} is ready
          </DialogTitle>
          <DialogDescription>
            It is live with {plural(mockApi.record_count, "record")} and{" "}
            {plural(mockApi.columns.length, "column")}. Call it with the URL
            and API Key below.
          </DialogDescription>
        </div>
      </div>
    </DialogHeader>

    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
      <MockApiDetails mockApi={mockApi} />
      <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        <KeyRound size={16} className="mt-0.5 shrink-0" aria-hidden />
        Keep the API Key private: anyone who has it can change your records.
        You can regenerate it on the Mock APIs page.
      </p>
      <MockApiUsage mockApi={mockApi} />
    </div>

    <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-center text-xs text-slate-500 sm:text-left">
        You can find these details again on the Mock APIs page.
      </p>
      <div className="flex gap-2">
        <Button asChild variant="outline" className="flex-1 sm:flex-none">
          <Link href="/app/mock-apis">Go to Mock APIs</Link>
        </Button>
        <DialogClose asChild>
          <Button className="flex-1 sm:flex-none">Done</Button>
        </DialogClose>
      </div>
    </div>
  </>
);
