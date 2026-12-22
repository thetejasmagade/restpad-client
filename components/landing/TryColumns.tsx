"use client";

import type { SampleValue } from "@/components/types";
import { DATATYPES, DATATYPE_GROUPS, findDatatype } from "@/utils/datatypes";
import { loadFaker, loadedFaker } from "@/utils/faker";
import { titleError, titleToKey } from "@/utils/mockApiColumns";
import { useEffect, useId, useState } from "react";

const RECORDS = 3;

interface Column {
  title: string;
  datatype: string;
  samples: SampleValue[];
}

/** Shown before Faker loads, so the first paint already has records. */
const START: Column[] = [
  { title: "Full name", datatype: "full_name", samples: ["Maya Patel", "Tomás Herrera", "Grace Okafor"] },
  { title: "Email", datatype: "email", samples: ["maya.patel@example.com", "tomas.h@example.net", "grace.okafor@example.org"] },
  { title: "Is admin", datatype: "boolean", samples: [false, true, false] },
];

const samplesFor = (datatypeId: string): SampleValue[] => {
  const faker = loadedFaker();
  const datatype = findDatatype(datatypeId);
  return Array.from({ length: RECORDS }, () =>
    faker && datatype ? datatype.sample(faker) : null
  );
};

/** A small, local copy of the API Builder: titles and datatypes in, records out. */
export function TryColumns() {
  const id = useId();
  const [columns, setColumns] = useState<Column[]>(START);
  const [status, setStatus] = useState("");

  // Faker is large, so it loads after the page, the same way the API Builder does it.
  useEffect(() => {
    void loadFaker();
  }, []);

  const keys = columns.map(({ title }) => titleToKey(title));
  const errors = columns.map(({ title }) => titleError(title, keys));

  const change = async (index: number, patch: Partial<Column>) => {
    if (patch.datatype) await loadFaker();
    setColumns((current) =>
      current.map((column, i) =>
        i === index
          ? {
              ...column,
              ...patch,
              samples: patch.datatype ? samplesFor(patch.datatype) : column.samples,
            }
          : column
      )
    );
    if (patch.datatype) {
      setStatus(`Records updated: ${findDatatype(patch.datatype)?.label} samples.`);
    }
  };

  const reshuffle = async () => {
    await loadFaker();
    setColumns((current) =>
      current.map((column) => ({ ...column, samples: samplesFor(column.datatype) }))
    );
    setStatus("New sample records.");
  };

  const records = Array.from({ length: RECORDS }, (_, row) => {
    const record: Record<string, SampleValue> = { id: row + 1 };
    columns.forEach((column, i) => {
      if (!errors[i]) record[keys[i]] = column.samples[row];
    });
    return record;
  });

  return (
    <div className="try">
      <div className="try-columns">
        <p>Try it: rename a column or change its datatype.</p>
        {columns.map((column, i) => {
          const error = errors[i];
          return (
            <div className="try-row" key={i}>
              <label>
                Column {i + 1}
                <input
                  value={column.title}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={`${id}-key-${i}`}
                  onChange={(event) => change(i, { title: event.target.value })}
                />
              </label>
              <label>
                <span>
                  <span className="sr-only">Column {i + 1} </span>Datatype
                </span>
                <select
                  value={column.datatype}
                  onChange={(event) => change(i, { datatype: event.target.value })}
                >
                  {DATATYPE_GROUPS.map((group) => (
                    <optgroup key={group} label={group}>
                      {DATATYPES.filter((datatype) => datatype.group === group).map(
                        (datatype) => (
                          <option key={datatype.id} value={datatype.id}>
                            {datatype.label}
                          </option>
                        )
                      )}
                    </optgroup>
                  ))}
                </select>
              </label>
              {error ? (
                <p className="error" id={`${id}-key-${i}`}>
                  {error}
                </p>
              ) : (
                <p className="key" id={`${id}-key-${i}`}>
                  Key: <code>{keys[i]}</code>
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="try-preview">
        <div className="try-preview-head">
          <span>Preview, 3 of 20 records</span>
          <button type="button" className="text-button" onClick={reshuffle}>
            New samples
          </button>
        </div>
        <pre className="code" tabIndex={0} aria-label="Preview of the records">
          {JSON.stringify(records, null, 2)}
        </pre>
      </div>
      <p className="sr-only" role="status">
        {status}
      </p>
    </div>
  );
}
