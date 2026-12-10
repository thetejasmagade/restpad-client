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
import { Button } from "@/components/ui/button";
import { MockApi, MockApiSettings } from "@/components/types";
import { updateMockApi } from "@/utils/mockApis";
import { MockApiSettingsForm } from "./MockApiSettingsForm";

interface Props {
  mockApi: MockApi;
  onSaved(mockApi: MockApi): void;
}

export const EditDialog = ({ mockApi, onSaved }: Props) => {
  const [open, setOpen] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const handleOpenChange = (newState: boolean) => {
    if (busy) return;
    setError("");
    setOpen(newState);
  };

  const save = async (settings: MockApiSettings) => {
    setBusy(true);
    setError("");
    try {
      const saved = await updateMockApi(mockApi.id, settings);
      onSaved(saved);
      setOpen(false);
      toast.success(`${saved.name} updated.`);
    } catch (error: any) {
      setError(error.message);
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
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
