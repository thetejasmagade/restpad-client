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
import { SAMPLE_RECORD_COUNT } from "@/utils/mockApiColumns";
import { useMemo } from "react";

type PreviewRow = { [columnId: string]: SampleValue };

export const DataPreviewTable = (props: ApiGeneratorComponentProps) => {
  const columns = useMemo(() => {
    const res: ColumnDef<PreviewRow>[] = props.fields.map((column) => ({
      accessorKey: column.id,
      header: column.name.toLocaleUpperCase(),
      // React renders nothing for a bare false.
      cell: ({ row }) => String(row.getValue(column.id) ?? ""),
    }));

    // Add static ID column at the beginning
    res.unshift({ accessorKey: "id", header: "ID" });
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
      return { width: `${100 / columns.length}%` };
    } else {
      return columnId === "id"
        ? { width: 60, maxWidth: 60 }
        : { width: 180, maxWidth: 180 };
    }
  };

  return (
    <div className="w-full rounded-md h-max overflow-auto">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="bg-gray-100">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className="truncate overflow-hidden whitespace-nowrap"
                  style={getColumnStyle(header.column.id)}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                      header.column.columnDef.header || 'COLUMN',
                      header.getContext()
                    )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody className="h-[37vh] md:h-[40vh] xl:h-auto">
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className="truncate overflow-hidden whitespace-nowrap"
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
