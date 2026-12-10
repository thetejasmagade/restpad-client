import { useState, MouseEvent } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface Props {
  /** Names both the button that opens the popup and the one that confirms. */
  action: string;
  busyLabel: string;
  title: string;
  description: string;
  /** The popup shows the message if this rejects, and closes otherwise. */
  onConfirm(): Promise<void>;
}

export const ConfirmDialog = (props: Props) => {
  const [open, setOpen] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const handleOpenChange = (newState: boolean) => {
    if (busy) return;
    setError("");
    setOpen(newState);
  };

  const confirm = async (e: MouseEvent<HTMLButtonElement>) => {
    // Pressing it would close the popup before the answer arrives.
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await props.onConfirm();
      setOpen(false);
    } catch (error: any) {
      setError(error.message);
    }
    setBusy(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          {props.action}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader className="min-w-0">
          <AlertDialogTitle className="break-words">
            {props.title}
          </AlertDialogTitle>
          <AlertDialogDescription>{props.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={confirm}
            className="bg-red-700 hover:bg-red-800"
          >
            {busy ? props.busyLabel : props.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
