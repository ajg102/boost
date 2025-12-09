"use client";

import type { FormSubmission } from "@boost/types";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { getFounderSubmissions } from "app/actions/founders/getFounderSubmissions";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { getStatusColors } from "lib/status-colors";
import { ArrowUpDown, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { isErr } from "models/error/utils";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

interface EnrichedFormSubmission extends Pick<FormSubmission, "id" | "created_at"> {
  status: string;
  status_label?: string;
  status_base_color?: string;
  form_title?: string | null;
  form_slug?: string | null;
}

interface FounderSubmissionsTabProps {
  userId: string;
  tenantSlug: string;
}

const formatDate = (date: Date | null | undefined): string => {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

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

export function FounderSubmissionsTab({ userId, tenantSlug }: FounderSubmissionsTabProps) {
  const [submissions, setSubmissions] = useState<EnrichedFormSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);

  useEffect(() => {
    const loadSubmissions = async () => {
      setIsLoading(true);
      const result = await getFounderSubmissions({
        tenantSlug,
        userId,
      });

      if (isErr(result)) {
        toast.error(result.error.message || "Failed to load submissions");
        setIsLoading(false);
        return;
      }

      // Transform submissions to enriched format
      // The server action already enriches with status_label and status_base_color
      const enriched = result.data.submissions.map((sub) => ({
        id: sub.id,
        created_at: sub.created_at,
        status: (sub as any).status || null,
        status_label: (sub as any).status_label || null,
        status_base_color: (sub as any).status_base_color || "gray",
        form_title: (sub as any).form_title,
        form_slug: (sub as any).form_slug,
      }));

      setSubmissions(enriched);
      setIsLoading(false);
    };

    void loadSubmissions();
  }, [tenantSlug, userId]);

  const columns: ColumnDef<EnrichedFormSubmission>[] = useMemo(
    () => [
      {
        accessorKey: "form_title",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="h-8 px-2 lg:px-3"
            >
              Form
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
          <div className="font-medium">{row.getValue("form_title") || "Unknown Form"}</div>
        ),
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
            <Link
              href={`/t/${tenantSlug}/dashboard/submission/${submission.id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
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
    [tenantSlug]
  );

  const table = useReactTable({
    data: submissions,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Submissions</h2>
          <p className="text-sm text-muted-foreground">
            View all form submissions for this founder
          </p>
        </div>
        <div className="text-center py-8 text-muted-foreground text-sm">Loading submissions...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Submissions</h2>
        <p className="text-sm text-muted-foreground">View all form submissions for this founder</p>
      </div>

      {submissions.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">No submissions found.</div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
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
      )}
    </div>
  );
}
