"use client";

import { getComments, type CommentData } from "app/actions/submissions/getComments";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { isErr } from "models/error/utils";
import { useCallback, useEffect, useState } from "react";
import { CommentFeedClient } from "./comment-feed-client";

interface CommentsFeedProps {
  formSubmissionId: string | null;
  tenantId: string;
  refreshKey?: number; // Key to force refresh when comments are added
}

/**
 * Client component that fetches and renders comments for a submission.
 */
export function CommentsFeed({ formSubmissionId, tenantId, refreshKey = 0 }: CommentsFeedProps) {
  const [comments, setComments] = useState<CommentData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    if (!formSubmissionId || !tenantId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const result = await getComments({
      tenantId,
      formSubmissionId,
    });

    if (isErr(result)) {
      setError(result.error.message);
      setIsLoading(false);
      return;
    }

    setComments(result.data);
    setIsLoading(false);
  }, [formSubmissionId, tenantId]);

  useEffect(() => {
    void fetchComments();
  }, [fetchComments, refreshKey]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Comments</CardTitle>
        <p className="text-sm text-muted-foreground">
          Comments and collaboration history for this submission
        </p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground text-sm">Loading comments...</div>
        ) : error ? (
          <div className="text-center py-8 text-destructive text-sm">
            Failed to load comments: {error}
          </div>
        ) : (
          <CommentFeedClient comments={comments} formSubmissionId={formSubmissionId || ""} />
        )}
      </CardContent>
    </Card>
  );
}
