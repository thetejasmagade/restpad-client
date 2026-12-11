import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MockApi, MockApiSettings } from "@/components/types";
import { updateMockApi } from "@/utils/mockApis";
import { MockApiSettingsForm } from "./MockApiSettingsForm";
import { useBusyAction } from "./useBusyAction";

interface Props {
  mockApi: MockApi;
  onSaved(mockApi: MockApi): void;
}

export const EditDialog = ({ mockApi, onSaved }: Props) => {
  const [open, setOpen] = useState<boolean>(false);
  const { busy, error, run, clearError } = useBusyAction();

  const handleOpenChange = (newState: boolean) => {
    if (busy) return;
    clearError();
    setOpen(newState);
  };

  const save = ({ name, allowed_domains }: MockApiSettings) => {
    // Only what the owner changed. The rest may be out of date here, and
    // sending it would undo a change made in another tab.
    const changes: Partial<MockApiSettings> = {};
    if (name !== mockApi.name) changes.name = name;
    if (allowed_domains.join() !== mockApi.allowed_domains.join()) {
      changes.allowed_domains = allowed_domains;
    }
    run(async () => {
      const saved = await updateMockApi(mockApi.id, changes);
      onSaved(saved);
      setOpen(false);
      toast.success(`${saved.name} updated.`);
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Pencil size={14} className="mr-1.5" aria-hidden />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader className="min-w-0">
          <DialogTitle className="break-words pr-4 leading-normal">
            Edit {mockApi.name}
          </DialogTitle>
          <DialogDescription>
            Columns can&apos;t be changed after generating.
          </DialogDescription>
        </DialogHeader>
        <MockApiSettingsForm
          initial={mockApi}
          submitLabel="Save"
          busyLabel="Saving..."
          busy={busy}
          error={error}
          onSubmit={save}
        />
      </DialogContent>
    </Dialog>
  );
};
