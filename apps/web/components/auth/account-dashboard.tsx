"use client";

import { UserSubmissionStats } from "app/actions/account/getUserStats";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { downloadFile } from "lib/downloadFile";
import { CheckCircle, Clock, Download, ExternalLink, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface AccountDashboardProps {
  stats: UserSubmissionStats;
}

/**
 * Renders the account dashboard showing submission statistics and a table of user submissions.
 *
 * The component displays summary cards (total submissions, completed, average completion time),
 * a paginated-style submissions table with status icons and badges, and actions for completed
 * submissions including viewing results and downloading a PDF. It manages per-journey PDF
 * generation/download state and surfaces success/error feedback via toasts.
 *
 * @param stats - UserSubmissionStats used to populate the summary cards and submissions table
 * @returns The dashboard UI with summary cards, a submissions table, and action buttons for each submission
 */
export function AccountDashboard({ stats }: AccountDashboardProps) {
  const [downloadingPdfs, setDownloadingPdfs] = useState<Set<string>>(new Set());

  const handleDownloadPDF = async (journeyId: string) => {
    if (downloadingPdfs.has(journeyId)) return;

    setDownloadingPdfs((prev) => new Set(prev).add(journeyId));

    try {
      const response = await fetch(`/api/journeys/${journeyId}/pdf`, {
        headers: { Accept: "application/pdf" },
        credentials: "include",
      });

      if (response.status === 302) {
        const data = await response.json();
        window.location.href = data.url;
        return;
      }

      if (!response.ok) {
        toast.error(response.statusText || "Failed to generate PDF");
        return;
      }

      await downloadFile(response, `business-journey-${journeyId.slice(0, 8)}.pdf`);
      toast.success("PDF downloaded successfully");
    } catch (error) {
      console.error("Error downloading PDF:", error);
      toast.error("Failed to download PDF");
    } finally {
      setDownloadingPdfs((prev) => {
        const newSet = new Set(prev);
        newSet.delete(journeyId);
        return newSet;
      });
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "abandoned":
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      completed: "default" as const,
      abandoned: "destructive" as const,
      active: "secondary" as const,
    };

    return (
      <Badge variant={variants[status as keyof typeof variants] || "secondary"}>{status}</Badge>
    );
  };

  return (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSubmissions}</div>
            <p className="text-xs text-muted-foreground">All time submissions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completedSubmissions}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalSubmissions > 0
                ? `${Math.round(
                    (stats.completedSubmissions / stats.totalSubmissions) * 100
                  )}% completion rate`
                : "No submissions yet"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Completion Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.averageCompletionTime ? formatDuration(stats.averageCompletionTime) : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.completedSubmissions > 0
                ? "Across completed submissions"
                : "No completed submissions"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Submissions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Your Submissions</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.submissions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg">No submissions yet</p>
              <p className="text-sm">Start your first journey to see it here!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Organization</TableHead>
                    <TableHead>Form</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.submissions.map((submission) => (
                    <TableRow key={submission.id}>
                      <TableCell className="font-medium">{submission.tenantDisplayName}</TableCell>
                      <TableCell>{submission.formTitle}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(submission.status)}
                          {getStatusBadge(submission.status)}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(submission.startedAt)}</TableCell>
                      <TableCell>
                        {submission.completedAt ? formatDate(submission.completedAt) : "-"}
                      </TableCell>
                      <TableCell>
                        {submission.completionTimeMinutes
                          ? formatDuration(submission.completionTimeMinutes)
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {submission.status === "completed" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  window.open(
                                    `/t/${submission.tenantSlug}/${submission.formSlug}/${submission.id}/results`,
                                    "_blank"
                                  )
                                }
                              >
                                <ExternalLink className="h-4 w-4 mr-1" />
                                View Results
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownloadPDF(submission.id)}
                                disabled={downloadingPdfs.has(submission.id)}
                              >
                                <Download className="h-4 w-4 mr-1" />
                                {downloadingPdfs.has(submission.id)
                                  ? "Generating..."
                                  : "Download PDF"}
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}