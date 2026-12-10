"use client";
import { useRef, useState, MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Plus, Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import { Field, MockApiDraft } from "../types";
import * as Types from "@/components/types";
import { FieldsSelector } from "@/components/api-generator/FieldsSelector";
import { GenerateDialog } from "@/components/mock-apis/GenerateDialog";
import { DataPreviewTable } from "@/components/base/DataPreviewTable";
import {
  MAX_COLUMNS,
  makeSamples,
  newColumnTitle,
  toMockApiDraft,
  validateColumns,
} from "@/utils/mockApiColumns";

interface AddNewFieldFnTypes {}

export const ApiGeneratorParent = () => {
  const [fields, setFields] = useState<Array<Field>>([
    {
      id: (Math.random() + 1).toString(36).substring(7),
      type: "",
      name: "Column 1",
      samples: makeSamples(""),
    },
  ]);

  // The columns present at the last failed attempt. Columns added since then
  // show no errors until the next one.
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  // Set once Generate API finds nothing wrong. The generate popup opens on it.
  const [draft, setDraft] = useState<MockApiDraft | null>(null);
  // There are two Generate API buttons, one for each screen size.
  const pressedButton = useRef<HTMLButtonElement | null>(null);

  const isFull = fields.length >= MAX_COLUMNS;
  const errors = validateColumns(fields);
  const shownErrors = fields.map((field, i) =>
    checkedIds.includes(field.id) ? errors[i] : {}
  );

  const generateHandler = (e: MouseEvent<HTMLButtonElement>) => {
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
    setDraft(toMockApiDraft(fields));
  };

  const addNewField = (options?: AddNewFieldFnTypes): void => {
    setFields([
      ...fields,
      {
        id: (Math.random() + 1).toString(36).substring(7),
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
        el.id === id ? { ...el, type: value, samples: makeSamples(value) } : el
      );
    } else if (handlerType === Types.ValueTypes.RemoveField) {
      if(temp.length > 1) temp = temp.filter((el) => (el.id != id));
    }

    setFields(temp);
  };

  return (
    <div className="block xl:flex justify-between items-end gap-4">
      <div className="w-full xl:w-1/2 mb-4 xl:mb-0">
        <div className="flex items-baseline justify-between mb-3">
          <p className="font-semibold text-lg">Select Your Fields</p>
          <div className="flex items-center justify-between gap-3 mr-2">
            <Button
              type="button"
              onClick={addNewField}
              disabled={isFull}
              className="px-3 py-2 text-xs font-medium text-center hidden md:inline-flex items-center text-white bg-[#101828] rounded-lg hover:bg-[#344054] focus:outline-none"
            >
              <Plus size={15} strokeWidth={3} className="mr-0 md:mr-1" />
              <span className="hidden md:block">Add New Column</span>
            </Button>
            <button
              className="glow-on-hover block xl:hidden"
              type="button"
              onClick={generateHandler}
            >
              <div className="flex items-center justify-between gap-2">
                <Sparkles size={15} strokeWidth={2} className="mr-0 md:mr-1" />
                <span>Generate API</span>
              </div>
            </button>
          </div>
        </div>
        <p role="status" className="text-sm text-gray-600">
          {isFull && (
            <span className="block mb-3">
              You&apos;ve reached the limit of {MAX_COLUMNS} columns.
            </span>
          )}
        </p>
        <div className="fields-parent-div border border-gray-300 p-2 rounded-md overflow-y-auto h-[40vh] xl:min-h-[80vh] xl:h-[80vh]">
          <FieldsSelector
            fields={fields}
            errors={shownErrors}
            fieldHandlerFn={fieldValueHandlerFn}
          />
          <div className="flex items-center justify-center my-6 md:hidden">
            <Button
              type="button"
              onClick={addNewField}
              disabled={isFull}
              className="px-3 py-2 text-xs font-medium text-center inline-flex items-center text-white bg-[#101828] rounded-lg hover:bg-[#344054] focus:outline-none"
            >
              <Plus size={15} strokeWidth={3} className="mr-1" />
              Add New Column
            </Button>
          </div>
        </div>
      </div>
      <div className="w-full xl:w-1/2">
        <div className="hidden xl:flex justify-end mb-3">
          <button
            className="glow-on-hover"
            type="button"
            onClick={generateHandler}
          >
            <div className="flex items-center justify-between gap-1">
              <Sparkles size={15} strokeWidth={2} className="mr-0 md:mr-1" />
              <span>Generate API</span>
            </div>
          </button>
        </div>
        <div className="rounded-md h-[43vh] md:h-[44vh] xl:h-[80vh] border border-gray-300">
          <DataPreviewTable fields={fields} />
        </div>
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
