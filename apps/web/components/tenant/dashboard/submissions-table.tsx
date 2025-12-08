"use client";

import { FormSubmission } from "@boost/types";
import {
  ColumnDef,
  ColumnFiltersState,
  Row,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Input } from "components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { downloadFile } from "lib/downloadFile";
import { getStatusColors } from "lib/status-colors";
import { ArrowUpDown, ChevronDown, ChevronUp, Download, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

/**
 * Enriched form submission type for UI display.
 * Extends the base FormSubmission with UI-only fields for status display and user information.
 */
interface EnrichedFormSubmission extends Pick<FormSubmission, "id" | "created_at"> {
  status: string; // form submission status key (e.g., "pending", "in_review", "approved", "rejected")
  status_label?: string; // display label for the status
  status_base_color?: string; // base color for styling
  user_name?: string | null;
  user_email?: string | null;
}

interface SubmissionsTableProps {
  submissions: EnrichedFormSubmission[];
}

const getStatusBadge = (label: string | undefined, baseColor: string | undefined) => {
  const safeLabel = label || "Unknown";
  const safeColor = baseColor || "gray";
  const colors = getStatusColors(safeColor);
  return (
    <Badge className={colors.badge} variant="secondary">
      {safeLabel}
    </Badge>
  );
};

const formatDate = (date: Date | null) => {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

/**
 * Renders an interactive table of journey submissions with sorting, filtering, pagination, and per-row detail links.
 *
 * @returns The rendered table element displaying the provided submissions along with filtering, sorting, pagination, and action controls.
 */
export function SubmissionsTable({ submissions }: SubmissionsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const params = useParams<{ tenantSlug: string }>();

  const columns: ColumnDef<EnrichedFormSubmission>[] = useMemo(
    () => [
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
        cell: ({ row }) => (
          <div className="font-medium">{row.getValue("user_name") || "Anonymous"}</div>
        ),
      },
      {
        accessorKey: "user_email",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="h-8 px-2 lg:px-3"
            >
              Email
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
        cell: ({ row }) => (
          <div className="text-sm text-muted-foreground">{row.getValue("user_email") || "N/A"}</div>
        ),
      },
      {
        accessorKey: "status_label",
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
        cell: ({ row }) => {
          const submission = row.original;
          return getStatusBadge(submission.status_label, submission.status_base_color);
        },
      },
      {
        accessorKey: "created_at",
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
          const date = row.getValue("created_at") as Date | null;
          return <div>{formatDate(date)}</div>;
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const submission = row.original;
          return (
            <Link href={`/dashboard/submission/${submission.id}`}>
              <Button variant="outline" size="sm">
                View Details
                <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          );
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    []
  );

  // Global filter function for searching across user_name and user_email
  const globalFilterFn = useMemo(
    () => (row: Row<EnrichedFormSubmission>, columnId: string, filterValue: string) => {
      if (!filterValue) return true;
      const searchValue = filterValue.toLowerCase();
      const userName = (row.original.user_name || "").toLowerCase();
      const userEmail = (row.original.user_email || "").toLowerCase();
      return userName.includes(searchValue) || userEmail.includes(searchValue);
    },
    []
  );

  const table = useReactTable({
    data: submissions,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
  });

  const exportSubmissions = useCallback(async () => {
    if (!params.tenantSlug) {
      return;
    }
    setIsExporting(true);
    try {
      const response = await fetch(`/api/submissions/export-csv?tenantSlug=${params.tenantSlug}`);
      if (!response.ok) {
        throw new Error(response.statusText || "Failed to export submissions");
      }
      await downloadFile(response, `submissions-${new Date().toLocaleString("en-US")}.csv`);
      toast.success("Submissions exported successfully");
    } catch (error) {
      console.error("Error exporting submissions:", error);
      toast.error("Failed to export submissions");
    } finally {
      setIsExporting(false);
    }
  }, [params]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between py-4">
        <Input
          placeholder="Filter by user name or email..."
          value={globalFilter}
          onChange={(event) => setGlobalFilter(event.target.value)}
          className="max-w-sm"
        />
        <Button disabled={isExporting} onClick={exportSubmissions}>
          <Download className="h-4 w-4" />
          {isExporting ? "Preparing download..." : "Export"}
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
                  No submissions found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
          {table.getFilteredRowModel().rows.length} submission(s) total.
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
