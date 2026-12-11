"use client";

import {
  ColumnDef,
  getCoreRowModel,
  useReactTable,
  flexRender,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiGeneratorComponentProps, SampleValue } from "../types";
import { SAMPLE_RECORD_COUNT, titleToKey } from "@/utils/mockApiColumns";
import { findDatatype } from "@/utils/datatypes";
import { useMemo } from "react";

const TYPE_COLOURS: Record<string, string> = {
  string: "bg-sky-50 text-sky-700 ring-sky-200",
  number: "bg-amber-50 text-amber-700 ring-amber-200",
  boolean: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

/** How a value of each datatype looks in the preview. */
const cellClass = (type?: string, value?: unknown) =>
  type === "number"
    ? "font-mono tabular-nums text-slate-700"
    : type === "boolean"
    ? `font-mono ${value ? "text-emerald-700" : "text-slate-500"}`
    : "text-slate-800";

type PreviewRow = { [columnId: string]: SampleValue };

export const DataPreviewTable = (props: ApiGeneratorComponentProps) => {
  const columns = useMemo(() => {
    const res: ColumnDef<PreviewRow>[] = props.fields.map((column) => ({
      accessorKey: column.id,
      header: () => (
        <>
          <span className="block truncate">
            {column.name.toLocaleUpperCase() || "COLUMN"}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-normal normal-case">
            {titleToKey(column.name) && (
              <code className="truncate font-mono text-slate-500">
                {titleToKey(column.name)}
              </code>
            )}
            {column.type ? (
              <span className={`rounded px-1 ring-1 ring-inset ${TYPE_COLOURS[column.type]}`}>
                {findDatatype(column.datatype)?.label ?? column.type}
              </span>
            ) : (
              <span className="text-amber-600">needs a datatype</span>
            )}
          </span>
        </>
      ),
      // React renders nothing for a bare false.
      cell: ({ row }) => String(row.getValue(column.id) ?? ""),
      meta: { type: column.type },
    }));

    // Add static ID column at the beginning
    res.unshift({
      accessorKey: "id",
      header: () => (
        <>
          <span className="block">ID</span>
          <span className="mt-0.5 block text-[11px] font-normal normal-case text-slate-500">
            <code className="font-mono">id</code>
          </span>
        </>
      ),
    });
    return res;
  }, [props.fields]);

  const data = useMemo(
    () =>
      Array.from({ length: SAMPLE_RECORD_COUNT }, (_, i) => {
        const row: PreviewRow = { id: i + 1 };
        props.fields.forEach((field) => {
          row[field.id] = field.samples[i];
        });
        return row;
      }),
    [props.fields]
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const isFewColumns = columns.length <= 4;

  const getColumnStyle = (columnId: string) => {
    if (isFewColumns) {
      return columnId === "id"
        ? { width: 64 }
        : { width: `${100 / (columns.length - 1)}%` };
    } else {
      return columnId === "id"
        ? { width: 64, minWidth: 64 }
        : { width: 180, minWidth: 180, maxWidth: 180 };
    }
  };

  return (
    // The table's own wrapper scrolls, so the header row can stick to its top.
    <div className="h-full w-full [&>div]:h-full">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className="sticky top-0 z-10 h-auto overflow-hidden whitespace-nowrap border-b border-slate-200 bg-slate-50 py-2 align-top text-xs font-semibold tracking-wide text-slate-600"
                  style={getColumnStyle(header.column.id)}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={`overflow-hidden whitespace-nowrap py-2.5 ${
                      cell.column.id === "id"
                        ? "font-mono text-slate-400"
                        : cellClass(
                            (cell.column.columnDef.meta as { type?: string })?.type,
                            cell.getValue()
                          )
                    }`}
                    style={getColumnStyle(cell.column.id)}
                  >
                    <div className="truncate w-full max-w-full cursor-default">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                No results.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
};
