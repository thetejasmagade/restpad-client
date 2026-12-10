import { useState } from "react";

/** Runs a popup's action, tracking whether it is busy and why it failed. */
export const useBusyAction = () => {
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error: any) {
      setError(error.message);
    }
    setBusy(false);
  };

  return { busy, error, run, clearError: () => setError("") };
};
