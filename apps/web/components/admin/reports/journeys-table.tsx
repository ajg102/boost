"use client";

import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { JourneyActions } from "components/admin/reports/journey-actions";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Checkbox } from "components/ui/checkbox";
import { Input } from "components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { downloadFile } from "lib/downloadFile";
import { CompletedJourneySession } from "lib/journey-sessions";
import { ArrowUpDown, ChevronDown, ChevronUp, Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface JourneysTableProps {
  journeys: CompletedJourneySession[];
}

/**
 * Render an interactive table of completed journey sessions with sorting, filtering, row selection, pagination, and per-row actions.
 *
 * Renders columns for user name, email, tenant, status (with badge), completion date, duration, and actions. Includes a top filter for user name, page-level select-all and per-row selection checkboxes, sortable columns where applicable, and previous/next pagination controls.
 *
 * @param journeys - Array of CompletedJourneySession records to display in the table
 * @returns The rendered table element
 */
export function JourneysTable({ journeys }: JourneysTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [isExporting, setIsExporting] = useState(false);

  const handleExportSelected = async () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    const selectedJourneyIds = selectedRows.map((row) => row.original.id);

    if (selectedJourneyIds.length === 0) {
      toast.error("Please select at least one journey to export");
      return;
    }

    try {
      setIsExporting(true);
      const response = await fetch("/api/journeys/bulk-export", {
        method: "POST",
        body: JSON.stringify({ journeyIds: selectedJourneyIds }),
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to export journeys");
      }

      downloadFile(response, `journeys-admin-export-${new Date().toISOString().slice(0, 10)}.zip`);

      toast.success("Journeys exported successfully");
    } catch (error) {
      console.error("Error exporting journeys:", error);
      toast.error("Failed to export journeys");
    } finally {
      setIsExporting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      completed: "default",
      abandoned: "destructive",
      active: "secondary",
    } as const;

    return <Badge variant={variants[status as keyof typeof variants] || "outline"}>{status}</Badge>;
  };

  const formatDuration = (startedAt: Date, completedAt: Date) => {
    const durationMs = completedAt.getTime() - startedAt.getTime();
    const minutes = Math.floor(durationMs / (1000 * 60));
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  };

  const columns: ColumnDef<CompletedJourneySession>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "user_name",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 lg:px-3"
          >
            User
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => <div>{row.getValue("user_name") || "Anonymous"}</div>,
    },
    {
      accessorKey: "user_email",
      header: "Email",
      cell: ({ row }) => <div>{row.getValue("user_email") || "N/A"}</div>,
    },
    {
      accessorKey: "tenant_display_name",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 lg:px-3"
          >
            Tenant
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => <div>{row.getValue("tenant_display_name")}</div>,
    },
    {
      accessorKey: "status",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 lg:px-3"
          >
            Status
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => getStatusBadge(row.getValue("status")),
    },
    {
      accessorKey: "completed_at",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 lg:px-3"
          >
            Completed
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("completed_at"));
        return <div>{date.toLocaleDateString()}</div>;
      },
    },
    {
      id: "duration",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-8 px-2 lg:px-3"
          >
            Duration
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const journey = row.original;
        return <div>{formatDuration(journey.started_at, journey.completed_at)}</div>;
      },
      sortingFn: (rowA, rowB) => {
        const durationA = rowA.original.completed_at.getTime() - rowA.original.started_at.getTime();
        const durationB = rowB.original.completed_at.getTime() - rowB.original.started_at.getTime();
        return durationA - durationB;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => <JourneyActions journeyId={row.original.id} />,
      enableSorting: false,
      enableHiding: false,
    },
  ];

  const table = useReactTable({
    data: journeys,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      rowSelection,
    },
  });

  return (
    <div className="w-full">
      <div className="flex items-center justify-between py-4">
        <Input
          placeholder="Filter by user name..."
          value={(table.getColumn("user_name")?.getFilterValue() as string) ?? ""}
          onChange={(event) => table.getColumn("user_name")?.setFilterValue(event.target.value)}
          className="max-w-sm"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportSelected}
          disabled={table.getFilteredSelectedRowModel().rows.length === 0 || isExporting}
        >
          <Download className="h-4 w-4" />
          {`Export Selected (${table.getFilteredSelectedRowModel().rows.length})`}
        </Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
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
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
          {table.getFilteredSelectedRowModel().rows.length} of{" "}
          {table.getFilteredRowModel().rows.length} row(s) selected.
        </div>
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
