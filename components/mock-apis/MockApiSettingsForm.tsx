import { useState, FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { MockApiSettings } from "@/components/types";

interface Props {
  initial: MockApiSettings;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  error: string;
  onSubmit(settings: MockApiSettings): void;
}

export const MockApiSettingsForm = (props: Props) => {
  const [name, setName] = useState<string>(props.initial.name);
  const [domains, setDomains] = useState<string>(
    props.initial.allowed_domains.join("\n")
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (props.busy) return;
    // The service cleans and checks the entries.
    props.onSubmit({ name, allowed_domains: domains.split(/[\n,]/) });
  };

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="mock-api-name">
        Name <span className="text-red-500" aria-hidden>*</span>
      </label>
      <Input
        id="mock-api-name"
        type="text"
        autoComplete="off"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mt-2 mb-4 border-2 bg-gray-50 border-gray-300"
      />
      <label htmlFor="mock-api-domains">
        Allowed Domains <span className="text-red-500" aria-hidden>*</span>
      </label>
      <textarea
        id="mock-api-domains"
        rows={3}
        required
        spellCheck={false}
        aria-describedby="mock-api-domains-hint"
        value={domains}
        onChange={(e) => setDomains(e.target.value)}
        className="mt-2 w-full rounded-md border-2 bg-gray-50 border-gray-300 px-3 py-1 text-sm shadow-sm outline-none focus:border-blue-800"
      />
      <p id="mock-api-domains-hint" className="text-sm text-muted-foreground">
        One per line, such as example.com or localhost:3000. Use * to permit
        every website. Without it, tools such as Postman and curl are refused.
      </p>
      <p role="alert" className="mt-4 break-words text-sm text-red-600">
        {props.error}
      </p>
      <DialogFooter className="mt-4">
        <Button
          type="submit"
          disabled={props.busy}
          className="bg-[#2a4680] hover:bg-blue-950"
        >
          {props.busy ? props.busyLabel : props.submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
};
