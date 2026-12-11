import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ApiGeneratorComponentProps } from "../types";
import * as Types from "@/components/types";
import { CaretSortIcon, CheckIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import { titleToKey } from "@/utils/mockApiColumns";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const columnTypes = [
  {
    name: "String",
    value: "string",
  },
  {
    name: "Boolean",
    value: "boolean",
  },
  {
    name: "Number",
    value: "number",
  },
];

const ColumnError = (props: { id: string; message?: string }) =>
  props.message ? (
    <p id={props.id} className="mt-1 text-xs text-red-600">
      {props.message}
    </p>
  ) : null;

export const FieldsSelector = (props: ApiGeneratorComponentProps) => {
  // The column whose datatype list is open, by id rather than position, so
  // removing a column can't hand its state to the next one.
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <>
      {props.fields.map((el, i) => {
        const errors = props.errors?.[i] ?? {};
        return (
          <div
            key={el.id}
            role="group"
            aria-label={`Column ${i + 1}`}
            className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-3"
          >
            <span
              aria-hidden
              className="mt-7 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600"
            >
              {i + 1}
            </span>
            <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
              <div className="min-w-0">
                <label
                  htmlFor={i + "_input"}
                  className="mb-1 block text-xs font-medium text-slate-500"
                >
                  Column Title
                </label>
                <Input
                  type="text"
                  id={i + "_input"}
                  className="w-full border-slate-300 font-medium"
                  placeholder={"Column " + (i + 1)}
                  value={el.name}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? i + "_input_error" : undefined}
                  onChange={(e) => {
                    props.fieldHandlerFn
                      ? props.fieldHandlerFn(
                          Types.ValueTypes.Name,
                          e.target.value,
                          el.id
                        )
                      : "";
                  }}
                />
                <ColumnError id={i + "_input_error"} message={errors.name} />
                {!errors.name && titleToKey(el.name) && (
                  <p className="mt-1 truncate text-xs text-slate-400">
                    Key{" "}
                    <code className="font-mono text-slate-500">
                      {titleToKey(el.name)}
                    </code>
                  </p>
                )}
              </div>
              <div className="min-w-0">
                <label
                  htmlFor={i + "_dropdown"}
                  className="mb-1 block text-xs font-medium text-slate-500"
                >
                  Datatype
                </label>
                <Popover
                  open={openId === el.id}
                  onOpenChange={(open: boolean) => setOpenId(open ? el.id : null)}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={openId === el.id}
                      id={i + "_dropdown"}
                      aria-invalid={!!errors.type}
                      aria-describedby={
                        errors.type ? i + "_dropdown_error" : undefined
                      }
                      className={cn(
                        "w-full justify-between border-slate-300 font-normal",
                        !el.type && "text-slate-500",
                        errors.type && "border-red-400"
                      )}
                    >
                      {el.type
                        ? columnTypes.find((type) => type.value === el.type)?.name
                        : "Select datatype..."}
                      <CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-0">
                    <Command>
                      <CommandInput
                        placeholder="Search datatype..."
                        className="h-9"
                      />
                      <CommandEmpty>No datatype found.</CommandEmpty>
                      <CommandGroup>
                        {columnTypes.map((type) => (
                          <CommandItem
                            className="cursor-pointer"
                            key={type.value}
                            value={type.value}
                            onSelect={(currentValue) => {
                              if (props.fieldHandlerFn)
                                props?.fieldHandlerFn(
                                  Types.ValueTypes.Type,
                                  currentValue === el.type ? "" : currentValue,
                                  el.id
                                );
                              setOpenId(null);
                            }}
                          >
                            {type.name}
                            <CheckIcon
                              className={cn(
                                "ml-auto h-4 w-4",
                                el.type === type.value
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
                <ColumnError id={i + "_dropdown_error"} message={errors.type} />
              </div>
            </div>
            <button
              type="button"
              aria-label={`Remove column ${i + 1}`}
              className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400"
              disabled={props.fields.length === 1}
              onClick={() =>
                props.fieldHandlerFn
                  ? props.fieldHandlerFn(
                      Types.ValueTypes.RemoveField,
                      "",
                      el.id
                    )
                  : ""
              }
            >
              <Trash2 size={18} aria-hidden />
            </button>
          </div>
        );
      })}
    </>
  );
};
