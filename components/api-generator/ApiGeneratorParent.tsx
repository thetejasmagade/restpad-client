"use client";
import { useEffect, useRef, useState, MouseEvent } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "../ui/button";
import { Field, MockApiDraft } from "../types";
import * as Types from "@/components/types";
import { FieldsSelector } from "@/components/api-generator/FieldsSelector";
import { GenerateDialog } from "@/components/mock-apis/GenerateDialog";
import { DataPreviewTable } from "@/components/base/DataPreviewTable";
import {
  SAMPLE_RECORD_COUNT,
  makeSamples,
  awaitsSamples,
  newColumnTitle,
  toMockApiDraft,
  validateColumns,
} from "@/utils/mockApiColumns";
import { findDatatype } from "@/utils/datatypes";
import { loadFaker, loadedFaker } from "@/utils/faker";
import { usePlanStore } from "@/store/usePlanStore";

interface AddNewFieldFnTypes {}

export const ApiGeneratorParent = () => {
  const [fields, setFields] = useState<Array<Field>>([
    {
      id: (Math.random() + 1).toString(36).substring(7),
      datatype: "",
      type: "",
      name: "Column 1",
      samples: makeSamples(""),
    },
  ]);

  // Fetch Faker while the user types the first title, so samples are
  // usually ready by the time a datatype is picked.
  useEffect(() => {
    loadFaker();
  }, []);

  // Fills in samples chosen before Faker had loaded.
  useEffect(() => {
    if (!fields.some(awaitsSamples)) return;
    let cancelled = false;
    loadFaker().then((faker) => {
      if (cancelled) return;
      setFields((current) =>
        current.map((field) =>
          awaitsSamples(field)
            ? { ...field, samples: makeSamples(field.datatype, faker) }
            : field
        )
      );
    });
    return () => {
      cancelled = true;
    };
  }, [fields]);

  // The columns present at the last failed attempt. Columns added since then
  // show no errors until the next one.
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  // Set once Generate API finds nothing wrong. The generate popup opens on it.
  const [draft, setDraft] = useState<MockApiDraft | null>(null);
  // Gets the focus back when the popup closes.
  const pressedButton = useRef<HTMLButtonElement | null>(null);

  const plan = usePlanStore((state) => state.plan);
  const maxColumns = plan?.limits.columns;
  const isFull = maxColumns !== undefined && fields.length >= maxColumns;
  const errors = validateColumns(fields);
  const shownErrors = fields.map((field, i) =>
    checkedIds.includes(field.id) ? errors[i] : {}
  );

  const generateHandler = async (e: MouseEvent<HTMLButtonElement>) => {
    const firstInvalid = errors.findIndex((error) => error.name || error.type);
    if (firstInvalid !== -1) {
      // Render the messages first, so that focusing the control announces them.
      flushSync(() => setCheckedIds(fields.map((field) => field.id)));
      const control = errors[firstInvalid].name ? "input" : "dropdown";
      document.getElementById(`${firstInvalid}_${control}`)?.focus();
      return;
    }
    setCheckedIds([]);
    pressedButton.current = e.currentTarget;
    // Never send empty samples, even when Generate beats Faker's download.
    let ready = fields;
    if (fields.some(awaitsSamples)) {
      const faker = await loadFaker();
      ready = fields.map((field) =>
        awaitsSamples(field)
          ? { ...field, samples: makeSamples(field.datatype, faker) }
          : field
      );
      setFields(ready);
    }
    setDraft(toMockApiDraft(ready));
  };

  const addNewField = (options?: AddNewFieldFnTypes): void => {
    setFields([
      ...fields,
      {
        id: (Math.random() + 1).toString(36).substring(7),
        datatype: "",
        type: "",
        name: newColumnTitle(fields),
        samples: makeSamples(""),
      },
    ]);

    setTimeout(() => {
      document.querySelector(".fields-parent-div")?.scrollTo({
        top: document.querySelector(".fields-parent-div")?.scrollHeight,
        behavior: "smooth",
      });
    }, 50);
  };

  const fieldValueHandlerFn = (
    handlerType: Types.ValueTypes,
    value: string,
    id?: string
  ) => {
    let temp = [...fields];
    if (handlerType === Types.ValueTypes.Name) {
      temp.map((el) => {
        if (el.id === id) {
          return (el.name = value);
        }
      });
    } else if (handlerType === Types.ValueTypes.Type) {
      temp = temp.map((el) =>
        el.id === id
          ? {
              ...el,
              datatype: value,
              type: findDatatype(value)?.type ?? "",
              samples: makeSamples(value, loadedFaker()),
            }
          : el
      );
    } else if (handlerType === Types.ValueTypes.RemoveField) {
      if(temp.length > 1) temp = temp.filter((el) => (el.id != id));
    }

    setFields(temp);
  };

  return (
    <div className="flex flex-col gap-5 xl:h-full">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/app/mock-apis"
            className="mb-1 inline-flex items-center gap-1 rounded text-sm text-slate-500 outline-none hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <ChevronLeft size={14} aria-hidden />
            Mock APIs
          </Link>
          <h1 className="text-xl font-semibold text-slate-900">API Builder</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add the columns your records need, check the sample data, then
            generate a Mock API.
          </p>
        </div>
        <Button type="button" onClick={generateHandler}>
          <Sparkles size={15} strokeWidth={2} className="mr-2" aria-hidden />
          Generate API
        </Button>
      </div>

      <div className="grid gap-5 xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:grid-rows-[minmax(0,1fr)]">
        <section
          aria-labelledby="columns_heading"
          className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-white shadow-sm xl:min-h-0"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <h3 id="columns_heading" className="font-semibold text-slate-900">
              Columns
            </h3>
            <span className="text-xs text-slate-500">
              {fields.length} of {maxColumns ?? "–"}
            </span>
          </div>
          <div className="fields-parent-div max-h-[55vh] min-h-0 space-y-2 overflow-y-auto p-3 xl:max-h-none xl:flex-1">
            <FieldsSelector
              fields={fields}
              errors={shownErrors}
              fieldHandlerFn={fieldValueHandlerFn}
            />
            <Button
              type="button"
              variant="outline"
              onClick={addNewField}
              disabled={isFull}
              className="h-11 w-full border-dashed border-slate-300 text-slate-600 shadow-none hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900"
            >
              <Plus size={16} className="mr-1.5" aria-hidden />
              Add New Column
            </Button>
            <p role="status" className="text-center text-sm text-slate-500">
              {isFull && plan &&
                `The ${plan.name} plan allows ${maxColumns} columns.`}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="preview_heading"
          className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-white shadow-sm xl:min-h-0"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-slate-100 px-4 py-3">
            <h3 id="preview_heading" className="font-semibold text-slate-900">
              Preview
            </h3>
            <span className="text-xs text-slate-500">
              {SAMPLE_RECORD_COUNT} sample records your Mock API starts with
            </span>
          </div>
          <div className="h-[60vh] min-h-0 xl:h-auto xl:flex-1 [&>div]:h-full">
            <DataPreviewTable fields={fields} />
          </div>
        </section>
      </div>
      {draft && (
        <GenerateDialog
          draft={draft}
          onClose={() => setDraft(null)}
          onClosed={() => pressedButton.current?.focus()}
        />
      )}
    </div>
  );
};
