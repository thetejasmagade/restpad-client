"use client";

import { SAMPLE_LANGUAGES } from "@/utils/sampleRequests";
import { useId, useState } from "react";

/** The same sample requests the app gives for a real Mock API, for a made-up one. */
export function LandingSampleRequest({ url }: { url: string }) {
  const name = useId();
  const [languageId, setLanguageId] = useState(SAMPLE_LANGUAGES[0].id);
  const [copied, setCopied] = useState("");
  const language =
    SAMPLE_LANGUAGES.find(({ id }) => id === languageId) ?? SAMPLE_LANGUAGES[0];
  const code = language.code(url, "YOUR_API_KEY");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(`Copied the ${language.label} request.`);
    } catch {
      setCopied("Couldn't copy. Select the request and copy it instead.");
    }
  };

  return (
    <div>
      <fieldset className="choices">
        <legend className="sr-only">Language</legend>
        {SAMPLE_LANGUAGES.map(({ id, label }) => (
          <span key={id}>
            <input
              type="radio"
              name={name}
              id={`${name}-${id}`}
              value={id}
              checked={id === languageId}
              onChange={() => {
                setLanguageId(id);
                setCopied("");
              }}
            />
            <label htmlFor={`${name}-${id}`}>{label}</label>
          </span>
        ))}
      </fieldset>
      <pre className="code" tabIndex={0} aria-label={`${language.label} request`}>
        {code}
      </pre>
      <div className="copy-row">
        <span className="quiet">
          A sample. Your Mock API&apos;s page fills in its own URL and key.
        </span>
        <button type="button" className="text-button" onClick={copy}>
          Copy
        </button>
      </div>
      <p className="sr-only" role="status">
        {copied}
      </p>
    </div>
  );
}
