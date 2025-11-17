"use client";

import { createComment } from "app/actions/submissions/createComment";
import type { SubmissionDetailsData } from "app/actions/submissions/getSubmissionDetails";
import { updateSubmissionStatus } from "app/actions/submissions/updateSubmissionStatus";
import CommentInput from "components/tenant/dashboard/comment-input";
import { useDashboardStatuses } from "components/tenant/dashboard/dashboard-settings-context";
import { ScoringDisplay } from "components/tenant/dashboard/scoring-display";
import { Badge } from "components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "components/ui/tabs";
import { getStatusColors } from "lib/status-colors";
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  History,
  MessageSquare,
  Target,
} from "lucide-react";
import { isErr } from "models/error/utils";
import { useEffect, useState } from "react";
import { getPriorityColor, getRecommendationIcon } from "services/submissions/submission-helpers";
import { toast } from "sonner";
import { CommentsFeed } from "./comments-feed";
import { SubmissionHistory } from "./submission-history";

interface SubmissionDetailsContentProps {
  data: SubmissionDetailsData;
  submissionId: string;
  tenantId: string;
}

/**
 * Renders the submission details content, reusable in both page and sheet contexts.
 *
 * @param data - Submission details data from getSubmissionDetails
 * @param submissionId - The submission/journey session ID
 * @param tenantId - The tenant ID
 * @returns The submission details UI content
 */
export function SubmissionDetailsContent({
  data,
  submissionId,
  tenantId,
}: SubmissionDetailsContentProps) {
  const {
    journeySession,
    formSubmissionId,
    formSubmissionStatus,
    canEdit,
    formAnswers,
    answers,
    recommendations,
    todos,
    milestones,
    scoringUrl,
  } = data;

  const availableStatuses = useDashboardStatuses();
  const [currentStatus, setCurrentStatus] = useState(formSubmissionStatus?.status || "");
  const [isUpdating, setIsUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [commentsRefreshKey, setCommentsRefreshKey] = useState(0);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  // Sync currentStatus when formSubmissionStatus prop changes
  useEffect(() => {
    if (formSubmissionStatus?.status) {
      setCurrentStatus(formSubmissionStatus.status);
    }
  }, [formSubmissionStatus?.status]);

  const handleStatusChange = async (newStatus: string) => {
    if (!formSubmissionId || newStatus === currentStatus) return;

    setIsUpdating(true);
    const result = await updateSubmissionStatus({
      tenantId,
      formSubmissionId,
      status: newStatus,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to update status");
      setIsUpdating(false);
    } else {
      setCurrentStatus(newStatus);
      toast.success("Status updated successfully");
      setIsUpdating(false);
      // Refresh history when status changes
      setHistoryRefreshKey((prev) => prev + 1);
    }
  };

  return (
    <div className="space-y-6">
      {/* Submission Information - At top with quick links */}
      <Card id="submission-info">
        <CardHeader>
          <CardTitle>Submission Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* User Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">User</p>
                <p className="font-medium">{journeySession.user_name || "Anonymous"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{journeySession.user_email || "N/A"}</p>
              </div>
            </div>

            {/* Status and Dates */}
            <div className="flex items-center gap-4 pt-4 border-t">
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                {formSubmissionStatus ? (
                  canEdit && formSubmissionId ? (
                    <Select
                      value={currentStatus}
                      onValueChange={handleStatusChange}
                      disabled={isUpdating}
                    >
                      <SelectTrigger
                        className={`w-[180px] ${
                          getStatusColors(
                            availableStatuses.find((s) => s.status === currentStatus)?.base_color ||
                              formSubmissionStatus?.status_base_color ||
                              "gray"
                          ).badge
                        }`}
                      >
                        <SelectValue>
                          {availableStatuses.find((s) => s.status === currentStatus)?.label ||
                            formSubmissionStatus?.status_label ||
                            currentStatus}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {availableStatuses.map((status) => {
                          const colors = getStatusColors(status.base_color);
                          return (
                            <SelectItem key={status.status} value={status.status}>
                              <div className="flex items-center gap-2">
                                <Badge className={colors.badge} variant="secondary">
                                  {status.label}
                                </Badge>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge
                      className={
                        getStatusColors(formSubmissionStatus.status_base_color || "gray").badge
                      }
                      variant="secondary"
                    >
                      {formSubmissionStatus.status_label || formSubmissionStatus.status}
                    </Badge>
                  )
                ) : (
                  <Badge
                    className={
                      journeySession.status === "completed"
                        ? "bg-green-100 text-green-800 border-green-300"
                        : journeySession.status === "active"
                        ? "bg-blue-100 text-blue-800 border-blue-300"
                        : "bg-gray-100 text-gray-800 border-gray-300"
                    }
                  >
                    {journeySession.status}
                  </Badge>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Started</p>
                <p className="font-medium">
                  {new Date(journeySession.started_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              {journeySession.completed_at && (
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="font-medium">
                    {new Date(journeySession.completed_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for organized content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger className="cursor-pointer" value="overview">
            Overview
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer" value="insights">
            <BarChart3 className="h-4 w-4 mr-2" />
            Insights
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer" value="form-answers">
            <FileText className="h-4 w-4 mr-2" />
            Form Answers
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer" value="comments">
            <MessageSquare className="h-4 w-4 mr-2" />
            Comments
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer" value="history">
            <History className="h-4 w-4 mr-2" />
            History
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Score Details Summary */}
          {scoringUrl && (
            <Card>
              <CardHeader>
                <CardTitle>Score Details</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  View detailed scoring analysis in the Insights tab.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("insights")}
                  className="text-primary hover:underline text-sm font-medium cursor-pointer"
                >
                  View Full Scoring Analysis →
                </button>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <Card id="recommendations">
              <CardHeader>
                <CardTitle>Recommendations</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Personalized recommendations based on the user's responses
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recommendations.map((recommendation) => (
                    <div
                      key={recommendation.id}
                      className="border-l-4 border-l-primary pl-4 space-y-2"
                    >
                      <div className="flex items-start gap-4">
                        <div className="shrink-0">{getRecommendationIcon(recommendation.rank)}</div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge className={getPriorityColor(recommendation.rank)}>
                              Priority {recommendation.rank}
                            </Badge>
                          </div>
                          <h3 className="font-semibold text-lg">{recommendation.title}</h3>
                          <p className="text-sm text-muted-foreground">{recommendation.summary}</p>
                          {Array.isArray(recommendation.reasons_json) &&
                            recommendation.reasons_json.length > 0 && (
                              <ul className="space-y-1 mt-2">
                                {(recommendation.reasons_json as string[]).map(
                                  (reason: string, index: number) => (
                                    <li key={index} className="flex items-start gap-2 text-sm">
                                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                                      <span>{reason}</span>
                                    </li>
                                  )
                                )}
                              </ul>
                            )}
                          {recommendation.program && (
                            <div className="mt-3 p-3 bg-muted/50 rounded-lg">
                              <p className="font-semibold">{recommendation.program.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {recommendation.program.summary}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          {/* Milestones */}
          {milestones.length > 0 && (
            <Card id="milestones">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <CardTitle>Milestones</CardTitle>
                </div>
                <p className="text-sm text-muted-foreground">
                  Key achievements on the user's growth journey
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {milestones.map((milestone) => (
                    <div
                      key={milestone.id}
                      className="p-4 rounded-lg border bg-linear-to-br from-green-50 to-emerald-50"
                    >
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold mb-1">{milestone.title}</h3>
                          <p className="text-sm text-muted-foreground mb-2">{milestone.summary}</p>
                          {milestone.target_at && (
                            <Badge variant="outline" className="text-xs bg-white">
                              <Calendar className="h-3 w-3 mr-1" />
                              Target: {new Date(milestone.target_at).toLocaleDateString()}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Items */}
          {todos.length > 0 && (
            <Card id="action-items">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-600" />
                  <CardTitle>Action Items</CardTitle>
                </div>
                <p className="text-sm text-muted-foreground">
                  Prioritized tasks to drive the user towards their goals
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {todos.map((todo) => (
                    <div key={todo.id} className="p-4 rounded-lg border-2">
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                          {todo.rank}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold mb-1">{todo.title}</h3>
                          <p className="text-sm text-muted-foreground mb-2">{todo.description}</p>
                          {todo.due_at && (
                            <Badge variant="outline" className="text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              Due {new Date(todo.due_at).toLocaleDateString()}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights" className="space-y-6 mt-6">
          {scoringUrl ? (
            <Card id="scoring">
              <CardHeader>
                <CardTitle>Scoring Analysis</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Detailed scoring analysis for this journey
                </p>
              </CardHeader>
              <CardContent>
                <ScoringDisplay journeyId={submissionId} url={scoringUrl} />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground text-center py-8">
                  No scoring data available for this submission.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Form Answers Tab */}
        <TabsContent value="form-answers" className="space-y-6 mt-6">
          {formAnswers.length > 0 ? (
            <Card id="form-answers">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  <CardTitle>Form Answers</CardTitle>
                </div>
                <p className="text-sm text-muted-foreground">
                  The user's responses to the form questions
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {formAnswers.map((answer) => {
                    const value = answers[answer.question_key];
                    let displayValue: string = "";

                    if (Array.isArray(value)) {
                      displayValue = value.join(", ");
                    } else if (typeof value === "object" && value !== null) {
                      displayValue = JSON.stringify(value, null, 2);
                    } else {
                      displayValue = value === null || value === undefined ? "N/A" : String(value);
                    }

                    return (
                      <div key={answer.id} className="border-l-4 border-l-primary pl-4 space-y-1">
                        <h4 className="font-medium">
                          {answer.field_label_snapshot || answer.question_key}
                        </h4>
                        <p className="text-sm text-muted-foreground">{displayValue}</p>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground text-center py-8">
                  No form answers available for this submission.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Comments Tab */}
        <TabsContent value="comments" className="space-y-6 mt-6">
          {formSubmissionId && (
            <CommentInput
              placeholder="Add a comment..."
              submissionId={formSubmissionId}
              onSubmit={async (payload) => {
                const result = await createComment({
                  tenantId,
                  formSubmissionId,
                  contentJson: payload.contentJson,
                  plainText: payload.plainText,
                  attachments: payload.attachments,
                });

                if (isErr(result)) {
                  toast.error(result.error.message || "Failed to create comment");
                } else {
                  toast.success("Comment added successfully");
                  // Refresh comments feed and history by incrementing refresh keys
                  setCommentsRefreshKey((prev) => prev + 1);
                  setHistoryRefreshKey((prev) => prev + 1);
                }
              }}
            />
          )}
          <CommentsFeed
            formSubmissionId={formSubmissionId}
            tenantId={tenantId}
            refreshKey={commentsRefreshKey}
          />
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6 mt-6">
          <SubmissionHistory
            formSubmissionId={formSubmissionId}
            tenantId={tenantId}
            refreshKey={historyRefreshKey}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
