"use client";

import type { TenantPaymentCurrent } from "@boost/types";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { AddPaymentDialog } from "components/admin/payments/add-payment-dialog";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface PaymentsTableProps {
  tenants: TenantPaymentCurrent[];
}

/**
 * Renders a table of tenants with their payment and subscription details and provides an action to update a tenant's payment.
 *
 * @param tenants - List of tenants whose payment and subscription information will be displayed in the table
 * @returns A table UI that displays tenant rows, sortable columns for specific fields, and an "Update Payment" action that opens the payment dialog for the selected tenant
 */
export function PaymentsTable({ tenants }: PaymentsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selectedTenant, setSelectedTenant] = useState<TenantPaymentCurrent | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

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

  const columns: ColumnDef<TenantPaymentCurrent>[] = [
    {
      accessorKey: "display_name",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Tenant
            {getSortIcon(column)}
          </Button>
        );
      },
      cell: ({ row }) => {
        const tenant = row.original;
        return (
          <Link
            href={`/admin/${tenant.id}/overview`}
            className="font-medium hover:underline text-blue-600"
          >
            {tenant.display_name}
          </Link>
        );
      },
    },
    {
      accessorKey: "slug",
      header: "Slug",
      cell: ({ row }) => <span className="font-mono text-sm">{row.getValue("slug")}</span>,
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
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const tenant = row.original;
        return (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelectedTenant(tenant);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Payment Record
          </Button>
        );
      },
    },
  ];

  const table = useReactTable({
    data: tenants,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  });

  return (
    <>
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
                  No tenants found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <AddPaymentDialog
        tenant={selectedTenant || undefined}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setSelectedTenant(null);
          }
        }}
      />
    </>
  );
}
