"use client";

import { createFounderNote } from "app/actions/founders/createFounderNote";
import { getFounderNotes } from "app/actions/founders/getFounderNotes";
import { CommentFeedClient } from "components/tenant/dashboard/comment-feed-client";
import CommentInput from "components/tenant/dashboard/comment-input";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { isErr } from "models/error/utils";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface FounderNote {
  id: string;
  founder_profile_id: string;
  tenant_id: string;
  created_by_user_id: string;
  created_by_user_name: string | null;
  created_by_user_email: string | null;
  content_json: any;
  plain_text: string;
  mentions_json: any[];
  attachments_json: any[];
  parent_note_id: string | null;
  root_note_id: string | null;
  depth: number | null;
  note_type: string;
  tags_json: any[];
  created_at: Date;
  updated_at: Date;
}

interface FounderNotesTabProps {
  founderProfileId: string;
  tenantId: string;
  tenantSlug: string;
}

export function FounderNotesTab({ founderProfileId, tenantId, tenantSlug }: FounderNotesTabProps) {
  const [notes, setNotes] = useState<FounderNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadNotes = async () => {
    setIsLoading(true);
    const result = await getFounderNotes({
      tenantId,
      founderProfileId,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to load notes");
      setIsLoading(false);
      return;
    }

    setNotes(result.data);
    setIsLoading(false);
  };

  useEffect(() => {
    void loadNotes();
  }, [tenantId, founderProfileId, refreshKey]);

  const handleSubmit = async (payload: {
    contentJson: any;
    plainText: string;
    attachments: Array<{
      s3Key: string;
      md5Hash: string;
      name: string;
      mime: string;
      size: number;
    }>;
  }) => {
    const result = await createFounderNote({
      tenantId,
      founderProfileId,
      contentJson: payload.contentJson,
      plainText: payload.plainText,
      attachments: payload.attachments,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to create note");
    } else {
      toast.success("Note added successfully");
      setRefreshKey((prev) => prev + 1);
    }
  };

  // Transform founder notes to match comment feed format
  const comments = notes.map((note) => ({
    id: note.id,
    form_submission_id: "", // Not used for founder notes
    tenant_id: note.tenant_id,
    created_by_user_id: note.created_by_user_id,
    created_by_user_name: note.created_by_user_name,
    created_by_user_email: note.created_by_user_email,
    content_json: note.content_json,
    plain_text: note.plain_text,
    mentions_json: note.mentions_json || [],
    attachments_json: note.attachments_json || [],
    parent_comment_id: note.parent_note_id,
    root_comment_id: note.root_note_id,
    depth: note.depth ?? 0,
    created_at: note.created_at,
    updated_at: note.updated_at,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Comments & Notes</h2>
        <p className="text-sm text-muted-foreground">Add comments and notes about this founder</p>
      </div>

      <CommentInput
        placeholder="Add a comment..."
        submissionId={founderProfileId}
        onSubmit={handleSubmit}
        attachmentUploadUrl={`/api/founders/${founderProfileId}/attachments`}
      />

      <Card>
        <CardHeader>
          <CardTitle>Comments</CardTitle>
          <p className="text-sm text-muted-foreground">
            Comments and collaboration history for this founder
          </p>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              Loading comments...
            </div>
          ) : (
            <CommentFeedClient comments={comments} formSubmissionId={founderProfileId} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
