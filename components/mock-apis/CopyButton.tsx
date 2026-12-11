import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  /** What is copied, as in "Copy URL". */
  label: string;
  value: string;
}

export const CopyButton = ({ label, value }: Props) => {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  const what = label[0].toUpperCase() + label.slice(1);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={copy}
        className="shrink-0"
      >
        {result === "copied" ? (
          <Check size={14} className="mr-1" aria-hidden />
        ) : (
          <Copy size={14} className="mr-1" aria-hidden />
        )}
        Copy<span className="sr-only"> {label}</span>
      </Button>
      {/* Not a toast: screen readers can't reach those while a popup is open. */}
      <span
        role="status"
        className={result === "failed" ? "text-xs text-red-600" : "sr-only"}
      >
        {result === "copied" && `${what} copied.`}
        {result === "failed" && `${what} couldn't be copied.`}
      </span>
    </>
  );
};
