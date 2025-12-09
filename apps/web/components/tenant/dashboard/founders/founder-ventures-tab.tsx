"use client";

import type { FormSubmission, FounderVenture } from "@boost/types";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { getFounderSubmissions } from "app/actions/founders/getFounderSubmissions";
import { getFounderVentures } from "app/actions/founders/getFounderVentures";
import { getSubmissionFormAnswers } from "app/actions/founders/getSubmissionFormAnswers";
import { importFromJourney } from "app/actions/founders/importFromJourney";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import {
  ArrowUpDown,
  Building2,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Download,
  ExternalLink,
  LayoutGrid,
  Loader2,
  MapPin,
  Plus,
  Table as TableIcon,
  TrendingUp,
} from "lucide-react";
import { isErr } from "models/error/utils";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FounderVentureForm } from "./founder-venture-form";

interface FounderVenturesTabProps {
  founderProfileId: string;
  userId: string;
  tenantSlug: string;
}

const isValidUrl = (url: string): boolean => {
  try {
    const parsedUrl = new URL(url);
    return ["http:", "https:"].includes(parsedUrl.protocol);
  } catch {
    return false;
  }
};

export function FounderVenturesTab({
  founderProfileId,
  userId,
  tenantSlug,
}: FounderVenturesTabProps) {
  const [ventures, setVentures] = useState<FounderVenture[]>([]);
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importedData, setImportedData] = useState<Partial<any> | null>(null);
  const [editingVenture, setEditingVenture] = useState<FounderVenture | null>(null);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const [expandedVenture, setExpandedVenture] = useState<string | null>(null);

  const loadVentures = async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
    }
    const result = await getFounderVentures({
      tenantSlug,
      founderProfileId,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to load ventures");
      if (showLoading) {
        setIsLoading(false);
      }
      return;
    }

    setVentures(result.data.ventures);
    if (showLoading) {
      setIsLoading(false);
    }
  };

  const loadSubmissions = async () => {
    const result = await getFounderSubmissions({
      tenantSlug,
      userId,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to load submissions");
      return;
    }

    setSubmissions(result.data.submissions);
  };

  useEffect(() => {
    void loadVentures(true);
  }, [tenantSlug, founderProfileId]);

  const handleImportClick = async () => {
    await loadSubmissions();
    setIsImportDialogOpen(true);
  };

  const handleImportFromSubmission = async (submission: FormSubmission) => {
    setIsImporting(true);
    try {
      // Fetch form answers for this submission
      const answersResult = await getSubmissionFormAnswers({
        tenantSlug,
        submissionId: submission.id,
      });

      if (isErr(answersResult)) {
        toast.error(answersResult.error.message || "Failed to load submission data");
        return;
      }

      const answers = answersResult.data.answers;
      const extractedData = await importFromJourney({ answers, tenantId: submission.tenant_id });

      if (isErr(extractedData)) {
        toast.error(extractedData.error.message || "Failed to import venture data");
        return;
      }

      setSelectedSubmission(submission);
      setImportedData(extractedData.data);
      setIsAddDialogOpen(true);
      setIsImportDialogOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "An unexpected error occurred during import"
      );
    } finally {
      setIsImporting(false);
    }
  };

  // Calculate metrics
  const metrics = useMemo(() => {
    const total = ventures.length;
    const withTraction = ventures.filter((v) => v.has_traction === true).length;
    const fundingStages = new Map<string, number>();
    const industries = new Map<string, number>();
    const stages = new Map<string, number>();
    const withRevenue = ventures.filter((v) => v.revenue_range).length;
    const withFunding = ventures.filter((v) => v.funding_stage).length;

    ventures.forEach((v) => {
      if (v.funding_stage) {
        fundingStages.set(v.funding_stage, (fundingStages.get(v.funding_stage) || 0) + 1);
      }
      if (v.industry) {
        industries.set(v.industry, (industries.get(v.industry) || 0) + 1);
      }
      if (v.company_stage) {
        stages.set(v.company_stage, (stages.get(v.company_stage) || 0) + 1);
      }
    });

    const topIndustry =
      Array.from(industries.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";
    const topStage = Array.from(stages.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";

    return {
      total,
      withTraction,
      withRevenue,
      withFunding,
      topIndustry,
      topStage,
      fundingStages: Array.from(fundingStages.entries()),
    };
  }, [ventures]);

  // Table columns
  const columns: ColumnDef<FounderVenture>[] = useMemo(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="h-8 px-2 lg:px-3"
            >
              Name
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
          <div className="font-medium">{row.getValue("name") || "Unnamed Venture"}</div>
        ),
      },
      {
        accessorKey: "industry",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="h-8 px-2 lg:px-3"
            >
              Industry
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
          const industry = row.getValue("industry") as string | null;
          return industry ? (
            <Badge variant="secondary">{industry}</Badge>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      },
      {
        accessorKey: "company_stage",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="h-8 px-2 lg:px-3"
            >
              Stage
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
          const stage = row.getValue("company_stage") as string | null;
          return stage || <span className="text-muted-foreground">—</span>;
        },
      },
      {
        accessorKey: "funding_stage",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="h-8 px-2 lg:px-3"
            >
              Funding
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
          const funding = row.getValue("funding_stage") as string | null;
          return funding || <span className="text-muted-foreground">—</span>;
        },
      },
      {
        accessorKey: "revenue_range",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="h-8 px-2 lg:px-3"
            >
              Revenue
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
          const revenue = row.getValue("revenue_range") as string | null;
          return revenue || <span className="text-muted-foreground">—</span>;
        },
      },
      {
        accessorKey: "has_traction",
        header: "Traction",
        cell: ({ row }) => {
          const hasTraction = row.getValue("has_traction") as boolean | null;
          return hasTraction ? (
            <Badge variant="default" className="bg-green-500">
              Yes
            </Badge>
          ) : (
            <span className="text-muted-foreground">No</span>
          );
        },
      },
      {
        accessorKey: "city",
        header: "Location",
        cell: ({ row }) => {
          const venture = row.original;
          const location = [venture.city, venture.region_code, venture.country_code]
            .filter(Boolean)
            .join(", ");
          return location || <span className="text-muted-foreground">—</span>;
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const venture = row.original;
          return (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingVenture(venture);
                setIsAddDialogOpen(true);
              }}
            >
              Edit
            </Button>
          );
        },
        enableSorting: false,
      },
    ],
    []
  );

  const table = useReactTable({
    data: ventures,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Ventures</h2>
          <p className="text-sm text-muted-foreground">Manage the founder's business ventures</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() => setViewMode(viewMode === "cards" ? "table" : "cards")}
          >
            {viewMode === "cards" ? (
              <>
                <TableIcon className="h-4 w-4 mr-2" />
                Table View
              </>
            ) : (
              <>
                <LayoutGrid className="h-4 w-4 mr-2" />
                Card View
              </>
            )}
          </Button>
          <Button variant="outline" onClick={handleImportClick}>
            <Download className="h-4 w-4 mr-2" />
            Import from Submission
          </Button>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Venture
          </Button>
        </div>
      </div>

      {/* Metrics */}
      {!isLoading && ventures.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Ventures</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">With Traction</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.withTraction}</div>
              <p className="text-xs text-muted-foreground">
                {metrics.total > 0
                  ? `${Math.round((metrics.withTraction / metrics.total) * 100)}% of ventures`
                  : "—"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">With Funding</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.withFunding}</div>
              <p className="text-xs text-muted-foreground">
                {metrics.fundingStages.length > 0
                  ? `${metrics.fundingStages.length} different stages`
                  : "No funding data"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Industry</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.topIndustry}</div>
              <p className="text-xs text-muted-foreground">
                {metrics.topStage !== "N/A" ? `Most common: ${metrics.topStage}` : "—"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground text-center py-8">Loading ventures...</p>
          </CardContent>
        </Card>
      ) : ventures.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground text-center py-8">
              No ventures found. Add a new venture to get started.
            </p>
          </CardContent>
        </Card>
      ) : viewMode === "table" ? (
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
                    No ventures found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ventures.map((venture) => (
            <Card key={venture.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{venture.name}</CardTitle>
                    {venture.industry && (
                      <Badge variant="secondary" className="mt-2">
                        {venture.industry}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingVenture(venture);
                      setIsAddDialogOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                {venture.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {venture.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 text-sm">
                  {venture.company_stage && (
                    <div>
                      <span className="text-muted-foreground">Stage: </span>
                      <span className="font-medium">{venture.company_stage}</span>
                    </div>
                  )}
                  {venture.funding_stage && (
                    <div>
                      <span className="text-muted-foreground">Funding: </span>
                      <span className="font-medium">{venture.funding_stage}</span>
                    </div>
                  )}
                  {venture.revenue_range && (
                    <div>
                      <span className="text-muted-foreground">Revenue: </span>
                      <span className="font-medium">{venture.revenue_range}</span>
                    </div>
                  )}
                  {venture.company_size && (
                    <div>
                      <span className="text-muted-foreground">Size: </span>
                      <span className="font-medium">{venture.company_size}</span>
                    </div>
                  )}
                </div>

                {venture.has_traction && (
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="bg-green-500">
                      Has Traction
                    </Badge>
                    {venture.traction_description && (
                      <span className="text-xs text-muted-foreground line-clamp-1">
                        {venture.traction_description}
                      </span>
                    )}
                  </div>
                )}

                {venture.website_url && isValidUrl(venture.website_url) && (
                  <a
                    href={venture.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline flex items-center gap-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Visit Website
                  </a>
                )}

                {expandedVenture === venture.id ? (
                  <div className="space-y-2 pt-2 border-t">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {venture.business_type && (
                        <div>
                          <span className="text-muted-foreground">Type: </span>
                          {venture.business_type}
                        </div>
                      )}
                      {venture.revenue_model && (
                        <div>
                          <span className="text-muted-foreground">Model: </span>
                          {venture.revenue_model}
                        </div>
                      )}
                      {venture.founded_year && (
                        <div>
                          <span className="text-muted-foreground">Founded: </span>
                          {new Date(venture.founded_year).getFullYear()}
                        </div>
                      )}
                      {venture.funding_amount_range && (
                        <div>
                          <span className="text-muted-foreground">Amount: </span>
                          {venture.funding_amount_range}
                        </div>
                      )}
                      {venture.customer_count_range_min !== null &&
                        venture.customer_count_range_max !== null && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Customers: </span>
                            {venture.customer_count_range_min}
                            {venture.customer_count_range_max !== venture.customer_count_range_min
                              ? ` - ${venture.customer_count_range_max}`
                              : ""}
                          </div>
                        )}
                      {venture.city && (
                        <div className="col-span-2">
                          <span className="text-muted-foreground">Location: </span>
                          {[venture.city, venture.region_code, venture.country_code]
                            .filter(Boolean)
                            .join(", ")}
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      onClick={() => setExpandedVenture(null)}
                    >
                      Show Less
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => setExpandedVenture(venture.id)}
                  >
                    Show More Details
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FounderVentureForm
        open={isAddDialogOpen || editingVenture !== null}
        onOpenChange={(open) => {
          setIsAddDialogOpen(open);
          if (!open) {
            setSelectedSubmission(null);
            setImportedData(null);
            setEditingVenture(null);
          }
        }}
        tenantSlug={tenantSlug}
        founderProfileId={founderProfileId}
        venture={editingVenture}
        initialData={importedData || undefined}
        onSuccess={(newVenture) => {
          if (newVenture) {
            // Optimistically add/update venture in list
            setVentures((prev) => {
              const existingIndex = prev.findIndex((v) => v.id === newVenture.id);
              if (existingIndex >= 0) {
                // Update existing
                const updated = [...prev];
                updated[existingIndex] = newVenture;
                return updated;
              } else {
                // Add new
                return [newVenture, ...prev];
              }
            });
          } else {
            // Fallback: refresh silently
            void loadVentures(false);
          }
          setSelectedSubmission(null);
          setImportedData(null);
          setEditingVenture(null);
        }}
      />

      <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import from Submission</DialogTitle>
            <DialogDescription>
              Select a submission to import venture data from. The form will be pre-filled with
              available information.
            </DialogDescription>
          </DialogHeader>
          {!isImporting ? (
            <div className="space-y-2">
              {submissions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No submissions found.
                </p>
              ) : (
                submissions.map((submission) => (
                  <Card
                    key={submission.id}
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleImportFromSubmission(submission)}
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">
                            {(submission as any).form_title || "Form Submission"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(submission.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Button variant="outline" size="sm">
                          Import
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2 flex flex-col items-center justify-center">
              <Loader2 className="h-10 w-10 animate-spin" />
              <p className="text-sm text-muted-foreground text-center">Importing venture data...</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
