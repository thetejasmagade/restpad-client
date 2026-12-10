import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  /** What is copied, as in "Copy URL". */
  label: string;
  value: string;
}

export const CopyButton = ({ label, value }: Props) => {
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2000);
    return () => clearTimeout(timer);
  }, [message]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("copied");
    } catch {
      setMessage("couldn't be copied");
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={copy}
        className="shrink-0"
      >
        {message === "copied" ? (
          <Check size={14} className="mr-1" aria-hidden />
        ) : (
          <Copy size={14} className="mr-1" aria-hidden />
        )}
        Copy<span className="sr-only"> {label}</span>
      </Button>
      {/* Not a toast: screen readers can't reach those while a popup is open. */}
      <span
        role="status"
        className={
          message && message !== "copied" ? "text-xs text-red-600" : "sr-only"
        }
      >
        {message && `${label[0].toUpperCase()}${label.slice(1)} ${message}.`}
      </span>
    </>
  );
};
