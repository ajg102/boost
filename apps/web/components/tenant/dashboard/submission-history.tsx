"use client";

import {
  getSubmissionHistory,
  type HistoryItem,
} from "app/actions/submissions/getSubmissionHistory";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { formatDistanceToNow } from "date-fns";
import { History as HistoryIcon, MessageSquare } from "lucide-react";
import { isErr } from "models/error/utils";
import { useCallback, useEffect, useState } from "react";

interface SubmissionHistoryProps {
  formSubmissionId: string | null;
  tenantId: string;
  refreshKey?: number; // Key to force refresh when history changes
}

/**
 * Client component that fetches and renders unified history for a submission.
 */
export function SubmissionHistory({
  formSubmissionId,
  tenantId,
  refreshKey = 0,
}: SubmissionHistoryProps) {
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!formSubmissionId || !tenantId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const result = await getSubmissionHistory({
      tenantId,
      formSubmissionId,
    });

    if (isErr(result)) {
      setError(result.error.message);
      setIsLoading(false);
      return;
    }

    setHistoryItems(result.data);
    setIsLoading(false);
  }, [formSubmissionId, tenantId]);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory, refreshKey]);

  if (!formSubmissionId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            No history available for this submission.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
        <p className="text-sm text-muted-foreground">
          Complete timeline of status changes and comments
        </p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground text-sm">Loading history...</div>
        ) : error ? (
          <div className="text-center py-8 text-destructive text-sm">
            Failed to load history: {error}
          </div>
        ) : historyItems.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No history available yet.
          </div>
        ) : (
          <div className="space-y-4">
            {historyItems.map((item) => (
              <div key={item.id} className="flex gap-4 pb-4 border-b last:border-b-0 last:pb-0">
                <div className="shrink-0">
                  {item.type === "comment" ? (
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <MessageSquare className="h-5 w-5 text-blue-600" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                      <HistoryIcon className="h-5 w-5 text-purple-600" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">
                          {item.user.name || item.user.email || "Unknown User"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-sm text-foreground mb-2">{item.message}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
