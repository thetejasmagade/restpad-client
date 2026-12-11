import { useState } from "react";
import confetti from "canvas-confetti";
import {
  Dialog,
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
  confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.9 } });
  confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.9 } });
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
          <>
            <MockApiDetails mockApi={mockApi} />
            <MockApiUsage mockApi={mockApi} />
          </>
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
