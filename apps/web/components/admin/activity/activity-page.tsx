"use client";

import { useAdmin } from "components/admin/admin-context";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent } from "components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "components/ui/dialog";
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "components/ui/tabs";
import { format, formatDistanceToNow } from "date-fns";
import {
  Activity,
  AlertCircle,
  Calendar,
  CheckCircle,
  ChevronDown,
  Clock,
  Eye,
  Filter,
  XCircle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

interface SessionActivitySummary {
  sessionId: string;
  tenantId: string;
  userId: string | null;
  status: string;
  startedAt: Date | null;
  completedAt: Date | null;
  lastActivityAt: Date | null;
  eventCount: number;
  answerCount: number;
  checkpointCount: number;
  todoCount: number;
  recentEvents: RecentEvent[];
  entryFormId: string | null;
  entryFormSlug: string | null;
}

interface RecentEvent {
  id: string;
  type: string;
  detail: string | null;
  payload: any;
  createdAt: Date | null;
  source: string;
}

interface SessionDetailActivity {
  sessionId: string;
  tenantId: string;
  userId: string | null;
  status: string;
  startedAt: Date | null;
  completedAt: Date | null;
  entryFormId: string | null;
  entryFormSlug: string | null;
  entryFormTitle: string | null;
  attrs: any;
  events: RecentEvent[];
  answers: SessionAnswer[];
  checkpoints: SessionCheckpoint[];
  todos: SessionTodo[];
  recommendations: SessionRecommendation[];
}

interface SessionAnswer {
  id: string;
  formId: string | null;
  formSlug: string | null;
  fieldId: string | null;
  questionKey: string | null;
  valueText: string | null;
  answerJson: any;
  createdAt: Date | null;
}

interface SessionCheckpoint {
  id: string;
  title: string;
  summary: string | null;
  state: string;
  targetAt: Date | null;
  payload: any;
  createdAt: Date | null;
}

interface SessionTodo {
  id: string;
  rank: number;
  title: string;
  description: string | null;
  status: string;
  dueAt: Date | null;
  meta: any;
  createdAt: Date | null;
}

interface SessionRecommendation {
  id: string;
  programId: string | null;
  rank: number;
  score: string | null;
  title: string | null;
  summary: string | null;
  reasons: any;
  createdAt: Date | null;
}

/**
 * Renders the admin activity page UI for browsing and inspecting session activities.
 *
 * Displays filter controls (tenant, status, date range, limit), a list of session activity
 * summaries with counts and recent events, and a dialog showing detailed session data
 * (events, answers, checkpoints, todos, recommendations).
 *
 * @returns A React element that renders the admin activity page with filtering, activity list, and session detail dialog.
 */
export default function AdminActivityPage() {
  const [activities, setActivities] = useState<SessionActivitySummary[]>([]);
  const [selectedSession, setSelectedSession] = useState<SessionDetailActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { tenants } = useAdmin();

  // Local filter state (not tied to URL)
  const [localFilters, setLocalFilters] = useState({
    tenantId: searchParams.get("tId") || "all",
    status: searchParams.get("status") || "all",
    limit: parseInt(searchParams.get("limit") || "50"),
    startDate: searchParams.get("from") || "2025-01-01",
    endDate:
      searchParams.get("to") ||
      new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });

  // Applied filters (from URL, used for API calls)
  const appliedFilters = {
    tenantId: searchParams.get("tId") || "all",
    status: searchParams.get("status") || "all",
    limit: parseInt(searchParams.get("limit") || "50"),
    startDate: searchParams.get("from") || "2025-01-01",
    endDate:
      searchParams.get("to") ||
      new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  };

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (appliedFilters.tenantId && appliedFilters.tenantId !== "all")
        params.append("tenantId", appliedFilters.tenantId);
      if (appliedFilters.status && appliedFilters.status !== "all")
        params.append("status", appliedFilters.status);
      if (appliedFilters.startDate) params.append("startDate", appliedFilters.startDate);
      if (appliedFilters.endDate) params.append("endDate", appliedFilters.endDate);
      params.append("limit", appliedFilters.limit.toString());

      const response = await fetch(`/api/admin/activity?${params}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`
        );
      }

      const data = await response.json();
      setActivities(data.activities || []);
    } catch (error) {
      console.error("Error fetching activities:", error);
      setError(error instanceof Error ? error.message : "Failed to fetch activities");
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, [
    appliedFilters.tenantId,
    appliedFilters.status,
    appliedFilters.limit,
    appliedFilters.startDate,
    appliedFilters.endDate,
  ]);

  const fetchSessionDetail = useCallback(
    async (sessionId: string) => {
      try {
        setSessionLoading(true);
        setError(null);

        const params = new URLSearchParams();
        if (appliedFilters.tenantId && appliedFilters.tenantId !== "all")
          params.append("tenantId", appliedFilters.tenantId);

        const response = await fetch(`/api/admin/activity/${sessionId}?${params}`);
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`
          );
        }

        const data = await response.json();
        setSelectedSession(data.sessionDetail || null);
      } catch (error) {
        console.error("Error fetching session detail:", error);
        setError(error instanceof Error ? error.message : "Failed to fetch session detail");
        setSelectedSession(null);
      } finally {
        setSessionLoading(false);
      }
    },
    [appliedFilters.tenantId]
  );

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // Helper function to update local filters
  const updateLocalFilters = useCallback((updates: Partial<typeof localFilters>) => {
    setLocalFilters((prev) => ({ ...prev, ...updates }));
  }, []);

  // Helper function to apply filters (update URL and fetch data)
  const applyFilters = useCallback(() => {
    const params = new URLSearchParams();

    Object.entries(localFilters).forEach(([key, value]) => {
      if (value === null || value === "" || value === "all") {
        params.delete(key);
      } else {
        // Map local filter keys to URL param keys
        const urlKey =
          key === "tenantId"
            ? "tId"
            : key === "startDate"
            ? "from"
            : key === "endDate"
            ? "to"
            : key;
        params.set(urlKey, value.toString());
      }
    });

    router.push(`?${params.toString()}`);
  }, [localFilters, router]);

  const getStatusIcon = useCallback((status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "abandoned":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "active":
        return <Activity className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  }, []);

  const getStatusBadge = useCallback((status: string) => {
    const variants = {
      completed: "default",
      abandoned: "destructive",
      active: "secondary",
    } as const;

    return <Badge variant={variants[status as keyof typeof variants] || "outline"}>{status}</Badge>;
  }, []);

  const formatEventType = useCallback((type: string) => {
    return type.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  }, []);

  const filteredActivities = useMemo(() => {
    return activities.filter((activity) => {
      if (
        appliedFilters.status &&
        appliedFilters.status !== "all" &&
        activity.status !== appliedFilters.status
      )
        return false;
      return true;
    });
  }, [activities, appliedFilters.status]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading activities...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Collapsible defaultOpen={false} className="bg-transparent">
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full justify-between bg-card">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <span>Filters</span>
            </div>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mt-4 bg-card rounded-lg border p-4">
          <div className="flex flex-col gap-3">
            <Label htmlFor="tenantId">ESO Tenant</Label>
            <Select
              value={localFilters.tenantId}
              onValueChange={(value) => updateLocalFilters({ tenantId: value })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All tenants" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tenants</SelectItem>
                {tenants.map((tenant) => (
                  <SelectItem key={tenant.id} value={tenant.id}>
                    {tenant.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="status">Session Status</Label>
            <Select
              value={localFilters.status}
              onValueChange={(value) => updateLocalFilters({ status: value })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="abandoned">Abandoned</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="startDate">Start Date</Label>
            <input
              id="startDate"
              type="date"
              value={localFilters.startDate}
              onChange={(e) => updateLocalFilters({ startDate: e.target.value })}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="endDate">End Date</Label>
            <input
              id="endDate"
              type="date"
              value={localFilters.endDate}
              onChange={(e) => updateLocalFilters({ endDate: e.target.value })}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="limit">Limit</Label>
            <Select
              value={localFilters.limit.toString()}
              onValueChange={(value) => updateLocalFilters({ limit: parseInt(value) })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="col-span-full flex justify-end">
            <Button onClick={applyFilters} className="w-full sm:w-auto">
              Apply Filters
            </Button>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Error Display */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2 text-red-800">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Error: {error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Activities List */}
      <div className="space-y-4">
        {filteredActivities.map((activity) => (
          <Card key={activity.sessionId}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {getStatusIcon(activity.status)}
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-semibold">Session</h3>
                      {getStatusBadge(activity.status)}
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-3 w-3" />
                        <span>
                          Started{" "}
                          {activity.startedAt
                            ? formatDistanceToNow(new Date(activity.startedAt), { addSuffix: true })
                            : "Unknown"}
                        </span>
                      </div>
                      {activity.lastActivityAt && (
                        <div className="flex items-center space-x-2">
                          <Clock className="h-3 w-3" />
                          <span>
                            Last activity{" "}
                            {formatDistanceToNow(new Date(activity.lastActivityAt), {
                              addSuffix: true,
                            })}
                          </span>
                        </div>
                      )}
                      {activity.entryFormSlug && (
                        <div className="flex items-center space-x-2">
                          <span>Form: {activity.entryFormSlug}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right text-sm">
                    <div className="flex space-x-4">
                      <span>{activity.eventCount} events</span>
                      <span>{activity.answerCount} answers</span>
                      <span>{activity.checkpointCount} checkpoints</span>
                      <span>{activity.todoCount} todos</span>
                    </div>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchSessionDetail(activity.sessionId)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="w-[80vw] max-w-none min-w-[80vw] max-h-[90vh] overflow-hidden flex flex-col">
                      <DialogHeader className="bg-background border-b pb-4">
                        <DialogTitle>Session Details</DialogTitle>
                        <DialogDescription>
                          Detailed activity for session {activity.sessionId}
                        </DialogDescription>
                      </DialogHeader>
                      {sessionLoading ? (
                        <div className="flex items-center justify-center h-32">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                        </div>
                      ) : selectedSession ? (
                        <Tabs defaultValue="events" className="w-full flex flex-col flex-1 min-h-0">
                          <TabsList className="grid w-full grid-cols-5 sticky top-0 z-10 border-b flex-shrink-0">
                            <TabsTrigger value="events">Events</TabsTrigger>
                            <TabsTrigger value="answers">Answers</TabsTrigger>
                            <TabsTrigger value="checkpoints">Checkpoints</TabsTrigger>
                            <TabsTrigger value="todos">Todos</TabsTrigger>
                            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
                          </TabsList>

                          <TabsContent
                            value="events"
                            className="flex-1 overflow-y-auto p-4 space-y-4 mt-0"
                          >
                            <div className="space-y-2">
                              {selectedSession.events.map((event) => (
                                <div key={event.id} className="border rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium">{formatEventType(event.type)}</h4>
                                    <span className="text-sm text-muted-foreground">
                                      {event.createdAt
                                        ? format(new Date(event.createdAt), "MMM d, yyyy HH:mm")
                                        : "Unknown"}
                                    </span>
                                  </div>
                                  {event.detail && (
                                    <p className="text-sm text-muted-foreground mt-1">
                                      {event.detail}
                                    </p>
                                  )}
                                  {event.payload && Object.keys(event.payload).length > 0 && (
                                    <pre className="text-xs bg-muted p-2 rounded mt-2 overflow-x-auto">
                                      {JSON.stringify(event.payload, null, 2)}
                                    </pre>
                                  )}
                                </div>
                              ))}
                            </div>
                          </TabsContent>

                          <TabsContent
                            value="answers"
                            className="flex-1 overflow-y-auto p-4 space-y-4 mt-0"
                          >
                            <div className="space-y-2">
                              {selectedSession.answers.map((answer) => (
                                <div key={answer.id} className="border rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium">
                                      {answer.questionKey || "Answer"}
                                    </h4>
                                    <span className="text-sm text-muted-foreground">
                                      {answer.createdAt
                                        ? format(new Date(answer.createdAt), "MMM d, yyyy HH:mm")
                                        : "Unknown"}
                                    </span>
                                  </div>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {answer.valueText || JSON.stringify(answer.answerJson)}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </TabsContent>

                          <TabsContent
                            value="checkpoints"
                            className="flex-1 overflow-y-auto p-4 space-y-4 mt-0"
                          >
                            <div className="space-y-2">
                              {selectedSession.checkpoints.map((checkpoint) => (
                                <div key={checkpoint.id} className="border rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium">{checkpoint.title}</h4>
                                    <Badge variant="outline">{checkpoint.state}</Badge>
                                  </div>
                                  {checkpoint.summary && (
                                    <p className="text-sm text-muted-foreground mt-1">
                                      {checkpoint.summary}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </TabsContent>

                          <TabsContent
                            value="todos"
                            className="flex-1 overflow-y-auto p-4 space-y-4 mt-0"
                          >
                            <div className="space-y-2">
                              {selectedSession.todos.map((todo) => (
                                <div key={todo.id} className="border rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium">{todo.title}</h4>
                                    <Badge variant="outline">{todo.status}</Badge>
                                  </div>
                                  {todo.description && (
                                    <p className="text-sm text-muted-foreground mt-1">
                                      {todo.description}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </TabsContent>

                          <TabsContent
                            value="recommendations"
                            className="flex-1 overflow-y-auto p-4 space-y-4 mt-0"
                          >
                            <div className="space-y-2">
                              {selectedSession.recommendations.map((rec) => (
                                <div key={rec.id} className="border rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium">{rec.title || "Recommendation"}</h4>
                                    <span className="text-sm text-muted-foreground">
                                      Rank: {rec.rank}
                                    </span>
                                  </div>
                                  {rec.summary && (
                                    <p className="text-sm text-muted-foreground mt-1">
                                      {rec.summary}
                                    </p>
                                  )}
                                  {rec.score && (
                                    <p className="text-sm text-muted-foreground">
                                      Score: {rec.score}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </TabsContent>
                        </Tabs>
                      ) : null}
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              {/* Recent Events Preview */}
              {activity.recentEvents.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <h4 className="text-sm font-medium mb-2">Recent Events</h4>
                  <div className="space-y-1">
                    {activity.recentEvents.map((event) => (
                      <div key={event.id} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{formatEventType(event.type)}</span>
                        <span className="text-muted-foreground">
                          {event.createdAt
                            ? formatDistanceToNow(new Date(event.createdAt), { addSuffix: true })
                            : "Unknown"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredActivities.length === 0 && !loading && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">
              {error
                ? "Failed to load activities"
                : "No activities found for the selected filters."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}