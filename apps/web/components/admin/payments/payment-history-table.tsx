"use client";

import { TenantPayment } from "@boost/types";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { format } from "date-fns";
import { ArrowDown, ArrowUp, Check } from "lucide-react";
import { useState } from "react";

interface PaymentHistoryTableProps {
  payments: TenantPayment[];
}

/**
 * Table component for displaying payment plan history
 */
export function PaymentHistoryTable({ payments }: PaymentHistoryTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "valid_from", desc: true }]);

  const getSortIcon = (column: any) => {
    const isSorted = column.getIsSorted();
    if (isSorted === "asc") return <ArrowUp className="ml-2 h-4 w-4" />;
    if (isSorted === "desc") return <ArrowDown className="ml-2 h-4 w-4" />;
    return null;
  };

  const planColors = {
    free: "bg-gray-100 text-gray-800",
    pilot: "bg-blue-100 text-blue-800",
    paid: "bg-green-100 text-green-800",
    enterprise: "bg-purple-100 text-purple-800",
  };

  const stateColors = {
    active: "bg-green-100 text-green-800",
    suspended: "bg-red-100 text-red-800",
  };

  const paymentStatusColors = {
    active: "bg-green-100 text-green-800",
    past_due: "bg-yellow-100 text-yellow-800",
    canceled: "bg-gray-100 text-gray-800",
    trialing: "bg-blue-100 text-blue-800",
    unpaid: "bg-red-100 text-red-800",
    incomplete: "bg-orange-100 text-orange-800",
  };

  const columns: ColumnDef<TenantPayment>[] = [
    {
      accessorKey: "is_current",
      header: "",
      cell: ({ row }) => {
        const isCurrent = row.getValue("is_current") as boolean;
        return (
          <>
            {isCurrent ? (
              <>
                <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                <span className="sr-only">Current plan</span>
              </>
            ) : (
              <>
                <div className="w-4" aria-hidden="true" />
                <span className="sr-only">Not current</span>
              </>
            )}
          </>
        );
      },
    },
    {
      accessorKey: "plan",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Plan
            {getSortIcon(column)}
          </Button>
        );
      },
      cell: ({ row }) => {
        const plan = row.getValue("plan") as string;
        return <Badge className={planColors[plan as keyof typeof planColors] || ""}>{plan}</Badge>;
      },
    },
    {
      accessorKey: "state",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            State
            {getSortIcon(column)}
          </Button>
        );
      },
      cell: ({ row }) => {
        const state = row.getValue("state") as string;
        return (
          <Badge className={stateColors[state as keyof typeof stateColors] || ""}>{state}</Badge>
        );
      },
    },
    {
      accessorKey: "payment_status",
      header: "Payment Status",
      cell: ({ row }) => {
        const status = row.getValue("payment_status") as string | null;
        if (!status) return <span className="text-muted-foreground">-</span>;
        return (
          <Badge className={paymentStatusColors[status as keyof typeof paymentStatusColors] || ""}>
            {status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "payment_provider",
      header: "Provider",
      cell: ({ row }) => {
        const provider = row.getValue("payment_provider") as string | null;
        return provider || <span className="text-muted-foreground">-</span>;
      },
    },
    {
      accessorKey: "subscription_id",
      header: "Subscription ID",
      cell: ({ row }) => {
        const subId = row.getValue("subscription_id") as string | null;
        return subId ? (
          <span className="font-mono text-xs">{subId}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        );
      },
    },
    {
      accessorKey: "billing_email",
      header: "Billing Email",
      cell: ({ row }) => {
        const email = row.getValue("billing_email") as string | null;
        return email || <span className="text-muted-foreground">-</span>;
      },
    },
    {
      accessorKey: "valid_from",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Valid From
            {getSortIcon(column)}
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = row.getValue("valid_from") as Date;
        return format(new Date(date), "MMM d, yyyy HH:mm");
      },
    },
    {
      accessorKey: "valid_to",
      header: "Valid To",
      cell: ({ row }) => {
        const date = row.getValue("valid_to") as Date | null;
        return date ? (
          format(new Date(date), "MMM d, yyyy HH:mm")
        ) : (
          <Badge variant="outline" className="bg-green-50">
            Current
          </Badge>
        );
      },
    },
    {
      accessorKey: "current_period_start",
      header: "Period Start",
      cell: ({ row }) => {
        const date = row.getValue("current_period_start") as Date | null;
        return date ? (
          format(new Date(date), "MMM d, yyyy")
        ) : (
          <span className="text-muted-foreground">-</span>
        );
      },
    },
    {
      accessorKey: "current_period_end",
      header: "Period End",
      cell: ({ row }) => {
        const date = row.getValue("current_period_end") as Date | null;
        return date ? (
          format(new Date(date), "MMM d, yyyy")
        ) : (
          <span className="text-muted-foreground">-</span>
        );
      },
    },
  ];

  const table = useReactTable({
    data: payments,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  });

  return (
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
                No payment history found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
