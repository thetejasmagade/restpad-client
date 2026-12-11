import { useState, MouseEvent } from "react";
import type { LucideIcon } from "lucide-react";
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
import { useBusyAction } from "./useBusyAction";

interface Props {
  /** Names both the button that opens the popup and the one that confirms. */
  action: string;
  busyLabel: string;
  /** Shown before the action on the button that opens the popup. */
  icon?: LucideIcon;
  /** Colours that button red, for actions that lose data. */
  destructive?: boolean;
  title: string;
  description: string;
  /** The popup shows the message if this rejects, and closes otherwise. */
  onConfirm(): Promise<void>;
}

export const ConfirmDialog = (props: Props) => {
  const [open, setOpen] = useState<boolean>(false);
  const { busy, error, run, clearError } = useBusyAction();
  const Icon = props.icon;

  const handleOpenChange = (newState: boolean) => {
    if (busy) return;
    clearError();
    setOpen(newState);
  };

  const confirm = (e: MouseEvent<HTMLButtonElement>) => {
    // Pressing it would close the popup before the answer arrives.
    e.preventDefault();
    run(async () => {
      await props.onConfirm();
      setOpen(false);
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={
            props.destructive
              ? "border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
              : undefined
          }
        >
          {Icon && <Icon size={14} className="mr-1.5" aria-hidden />}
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
