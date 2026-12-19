"use client";
import { useEffect, useMemo, useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import csharp from "highlight.js/lib/languages/csharp";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import php from "highlight.js/lib/languages/php";
import python from "highlight.js/lib/languages/python";
import ruby from "highlight.js/lib/languages/ruby";
import { MockApi } from "@/components/types";
import { mockApiUrl } from "@/utils/mockApis";
import { SAMPLE_LANGUAGES, sampleQueries } from "@/utils/sampleRequests";
import { CopyButton } from "./CopyButton";

// Only these languages, to keep the bundle small.
Object.entries({ bash, csharp, go, java, javascript, php, python, ruby }).forEach(
  ([name, language]) => hljs.registerLanguage(name, language)
);

const STORAGE_KEY = "restpad.sampleLanguage";
const CHOSEN_EVENT = "restpad:sample-language";

/** The language last chosen on any card, kept between visits. */
const useChosenLanguage = () => {
  const [chosen, setChosen] = useState(SAMPLE_LANGUAGES[0].id);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SAMPLE_LANGUAGES.some(({ id }) => id === saved)) setChosen(saved);
    // Other cards on the page follow the choice.
    const follow = (e: Event) => setChosen((e as CustomEvent<string>).detail);
    window.addEventListener(CHOSEN_EVENT, follow);
    return () => window.removeEventListener(CHOSEN_EVENT, follow);
  }, []);

  const choose = (id: string) => {
    localStorage.setItem(STORAGE_KEY, id);
    window.dispatchEvent(new CustomEvent(CHOSEN_EVENT, { detail: id }));
  };
  return [chosen, choose] as const;
};

/** Requests that list a Mock API's records (all, a page, or filtered) in
 * several languages. */
export const SampleRequests = ({ mockApi }: { mockApi: MockApi }) => {
  const [chosen, choose] = useChosenLanguage();
  const queries = useMemo(() => sampleQueries(mockApi.columns), [mockApi.columns]);
  const [queryId, setQueryId] = useState(queries[0].id);
  const query = queries.find(({ id }) => id === queryId) ?? queries[0];
  const url = mockApiUrl(mockApi) + query.query;
  const domains = mockApi.allowed_domains;
  const language =
    SAMPLE_LANGUAGES.find(({ id }) => id === chosen) ?? SAMPLE_LANGUAGES[0];

  const samples = useMemo(
    () =>
      SAMPLE_LANGUAGES.map((sample) => {
        const code = sample.code(url, mockApi.api_key);
        // highlight.js escapes the code, so its HTML is safe to insert.
        const html = hljs.highlight(code, { language: sample.highlight }).value;
        return { ...sample, code, html };
      }),
    [url, mockApi.api_key]
  );
  const current = samples.find(({ id }) => id === language.id)!;

  return (
    <div className="min-w-0">
      <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
        Sample request
      </h3>
      <fieldset className="mb-2">
        <legend className="sr-only">What the sample request lists</legend>
        <div className="flex flex-wrap gap-1.5">
          {queries.map(({ id, label }) => (
            <label key={id} className="cursor-pointer">
              <input
                type="radio"
                name={`sample-query-${mockApi.id}`}
                value={id}
                checked={id === query.id}
                onChange={() => setQueryId(id)}
                className="peer sr-only"
              />
              <span className="inline-block rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 peer-checked:border-slate-900 peer-checked:bg-slate-900 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400 peer-focus-visible:ring-offset-1">
                {label}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-sm text-slate-500">{query.description}</p>
      </fieldset>
      <Tabs.Root value={language.id} onValueChange={choose}>
        <div className="overflow-hidden rounded-md border border-slate-800 bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-700 pr-2">
            <Tabs.List
              aria-label="Sample request language"
              className="flex min-w-0 flex-1 overflow-x-auto"
            >
              {samples.map(({ id, label }) => (
                <Tabs.Trigger
                  key={id}
                  value={id}
                  className="shrink-0 border-b-2 border-transparent px-3 py-2.5 text-xs font-medium text-slate-400 outline-none transition-colors hover:text-slate-200 focus-visible:bg-slate-800 data-[state=active]:border-sky-400 data-[state=active]:text-white"
                >
                  {label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
            <CopyButton label="sample request" value={current.code} />
          </div>
          {samples.map(({ id, label, highlight, html }) => (
            <Tabs.Content key={id} value={id} className="outline-none">
              <pre
                aria-label={`${label} sample request`}
                className="code-sample overflow-x-auto p-3 font-mono text-[13px] leading-5 text-slate-100"
              >
                <code
                  className={`language-${highlight}`}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </pre>
            </Tabs.Content>
          ))}
        </div>
      </Tabs.Root>
      {!domains.includes("*") && (
        <p className="mt-1.5 break-words text-sm text-slate-500">
          This only works from {domains.join(", ")}.
        </p>
      )}
      {!domains.includes("*") && !language.browser && (
        <p className="mt-1 text-sm text-amber-700">
          Servers and tools such as cURL send no domain, so they are refused.
          Add * to the Allowed Domains to call this Mock API from {language.label}.
        </p>
      )}
    </div>
  );
};
