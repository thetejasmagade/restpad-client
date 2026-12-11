import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ApiGeneratorComponentProps } from "../types";
import * as Types from "@/components/types";
import { CaretSortIcon, CheckIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import { titleToKey } from "@/utils/mockApiColumns";
import { DATATYPES, DATATYPE_GROUPS, findDatatype } from "@/utils/datatypes";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const TYPE_COLOURS: Record<string, string> = {
  string: "bg-sky-50 text-sky-700 ring-sky-200",
  number: "bg-amber-50 text-amber-700 ring-amber-200",
  boolean: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

/** Plain text search, so "date" finds the dates and not Latitude. */
const matchDatatype = (value: string, search: string) =>
  value.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0;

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
                        !el.datatype && "text-slate-500",
                        errors.type && "border-red-400"
                      )}
                    >
                      <span className="truncate">
                        {findDatatype(el.datatype)?.label ?? "Select datatype..."}
                      </span>
                      <CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-72 p-0">
                    <Command filter={matchDatatype}>
                      <CommandInput
                        placeholder="Search datatypes..."
                        className="h-9"
                      />
                      <CommandList className="max-h-80">
                        <CommandEmpty>No datatype found.</CommandEmpty>
                        {DATATYPE_GROUPS.map((group) => (
                          <CommandGroup key={group} heading={group}>
                            {DATATYPES.filter((d) => d.group === group).map(
                              (datatype) => (
                                <CommandItem
                                  className="cursor-pointer"
                                  key={datatype.id}
                                  // What the search matches: name, group and type.
                                  value={`${datatype.label} ${group} ${datatype.type}`}
                                  onSelect={() => {
                                    props.fieldHandlerFn?.(
                                      Types.ValueTypes.Type,
                                      // Choosing it again clears it.
                                      datatype.id === el.datatype ? "" : datatype.id,
                                      el.id
                                    );
                                    setOpenId(null);
                                  }}
                                >
                                  {datatype.label}
                                  <span className="ml-auto flex items-center gap-2">
                                    {group !== "Basic" && (
                                      // Not part of the option's name.
                                      <span
                                        aria-hidden
                                        className={`rounded px-1 text-[11px] ring-1 ring-inset ${TYPE_COLOURS[datatype.type]}`}
                                      >
                                        {datatype.type}
                                      </span>
                                    )}
                                    <CheckIcon
                                      className={cn(
                                        "h-4 w-4",
                                        el.datatype === datatype.id
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                  </span>
                                </CommandItem>
                              )
                            )}
                          </CommandGroup>
                        ))}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <ColumnError id={i + "_dropdown_error"} message={errors.type} />
              </div>
            </div>
            <button
              type="button"
              aria-label={`Remove column ${i + 1}`}
              className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-red-500 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-red-500"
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
