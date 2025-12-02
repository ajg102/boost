"use client";

import Link from "@tiptap/extension-link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { CommentData } from "app/actions/submissions/getComments";
import { Avatar, AvatarFallback } from "components/ui/avatar";
import { Card, CardContent } from "components/ui/card";
import { formatDistanceToNow } from "date-fns";
import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Music,
  Paperclip,
  Video,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface CommentFeedClientProps {
  comments: CommentData[];
  formSubmissionId: string;
}

/**
 * Client component that renders a feed of comments.
 */
export function CommentFeedClient({ comments, formSubmissionId }: CommentFeedClientProps) {
  if (!comments || !Array.isArray(comments) || comments.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        No comments yet. Be the first to add a comment!
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} formSubmissionId={formSubmissionId} />
      ))}
    </div>
  );
}

interface CommentItemProps {
  comment: CommentData;
  formSubmissionId: string;
}

interface CachedUrl {
  url: string;
  etag: string;
  expiresAt: number;
}

function CommentItem({ comment, formSubmissionId }: CommentItemProps) {
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const urlCacheRef = useRef<Record<string, CachedUrl>>({});

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        protocols: ["http", "https", "mailto"],
      }),
    ],
    content: comment.content_json,
    immediatelyRender: false,
    editable: false,
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none focus:outline-none",
      },
    },
  });

  // Load presigned URLs for attachments with caching
  useEffect(() => {
    if (comment.attachments_json.length === 0) return;

    const loadAttachmentUrls = async () => {
      setLoadingAttachments(true);
      const urls: Record<string, string> = {};
      const cache = urlCacheRef.current;

      for (const attachment of comment.attachments_json) {
        // Check cache first
        const cached = cache[attachment.s3Key];
        const now = Date.now();

        if (cached && cached.expiresAt > now) {
          // Use cached URL
          urls[attachment.s3Key] = cached.url;
          continue;
        }

        try {
          // Build request with If-None-Match header if we have an ETag
          const headers: HeadersInit = {};
          if (cached?.etag) {
            headers["If-None-Match"] = `"${cached.etag}"`;
          }

          const response = await fetch(
            `/api/submissions/${formSubmissionId}/attachments?s3Key=${encodeURIComponent(
              attachment.s3Key
            )}`,
            { headers }
          );

          if (response.status === 304) {
            // Not modified - use cached URL and refresh expiration
            if (cached) {
              // Extract TTL from Cache-Control header or use default
              const cacheControl = response.headers.get("Cache-Control");
              let expiresIn = 3600; // Default TTL in seconds
              if (cacheControl) {
                const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
                if (maxAgeMatch) {
                  expiresIn = parseInt(maxAgeMatch[1], 10);
                }
              }
              // Update cache expiration
              cached.expiresAt = now + expiresIn * 1000;
              cache[attachment.s3Key] = cached;
              urls[attachment.s3Key] = cached.url;
            }
            continue;
          }

          if (response.ok) {
            const result = await response.json();
            if (result.success && result.url) {
              urls[attachment.s3Key] = result.url;

              // Cache the URL with ETag and expiration
              const etag = result.etag || response.headers.get("ETag")?.replace(/"/g, "");
              if (etag) {
                const expiresIn = result.expiresIn || 3600;
                cache[attachment.s3Key] = {
                  url: result.url,
                  etag,
                  expiresAt: now + expiresIn * 1000,
                };
              }
            }
          }
        } catch (error) {
          console.error(`Failed to load attachment URL for ${attachment.s3Key}:`, error);
        }
      }

      setAttachmentUrls(urls);
      setLoadingAttachments(false);
    };

    void loadAttachmentUrls();
  }, [comment.attachments_json, formSubmissionId]);

  const initials =
    comment.created_by_user_name
      ?.split(" ")
      .map((name) => name.charAt(0))
      .join("")
      .toUpperCase() ||
    comment.created_by_user_email?.charAt(0).toUpperCase() ||
    "?";

  const displayName =
    comment.created_by_user_name || comment.created_by_user_email || "Unknown User";

  return (
    <Card className="border-l-4 border-l-primary">
      <CardContent className="p-4">
        <div className="flex gap-3">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-sm">{displayName}</span>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
              </span>
            </div>

            {/* Rich text content */}
            {editor && (
              <div className="text-sm text-foreground mb-2">
                <EditorContent editor={editor} />
              </div>
            )}

            {/* Plain text fallback if no rich content */}
            {(!comment.content_json || Object.keys(comment.content_json).length === 0) &&
              comment.plain_text && (
                <p className="text-sm text-foreground mb-2 whitespace-pre-wrap">
                  {comment.plain_text}
                </p>
              )}

            {/* Attachments */}
            {comment.attachments_json.length > 0 && (
              <div className="mt-3 space-y-3">
                {comment.attachments_json.map((attachment, idx) => {
                  const url = attachmentUrls[attachment.s3Key];
                  const sizeMB = (attachment.size / (1024 * 1024)).toFixed(2);
                  const isImage = attachment.mime.startsWith("image/");
                  const isVideo = attachment.mime.startsWith("video/");
                  const isAudio = attachment.mime.startsWith("audio/");
                  const isPDF = attachment.mime === "application/pdf";

                  return (
                    <div key={idx} className="space-y-2">
                      {/* Preview Section - Only for images */}
                      {url && isImage && (
                        <div className="rounded-lg border overflow-hidden bg-muted/30">
                          <div className="relative w-full aspect-video max-h-96 bg-muted flex items-center justify-center">
                            <img
                              src={url}
                              alt={attachment.name}
                              className="max-w-full max-h-96 object-contain"
                              loading="lazy"
                            />
                          </div>
                        </div>
                      )}

                      {/* File Info Section */}
                      <div className="flex items-center gap-2 p-2 border rounded-lg bg-muted/50 text-xs">
                        {isImage ? (
                          <ImageIcon className="h-3 w-3 text-muted-foreground shrink-0" />
                        ) : isVideo ? (
                          <Video className="h-3 w-3 text-muted-foreground shrink-0" />
                        ) : isAudio ? (
                          <Music className="h-3 w-3 text-muted-foreground shrink-0" />
                        ) : isPDF ? (
                          <FileText className="h-3 w-3 text-muted-foreground shrink-0" />
                        ) : (
                          <Paperclip className="h-3 w-3 text-muted-foreground shrink-0" />
                        )}
                        <span className="flex-1 truncate">{attachment.name}</span>
                        <span className="text-muted-foreground shrink-0">{sizeMB} MB</span>
                        {url && (
                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={url}
                              className="text-primary hover:underline flex items-center gap-1"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Open
                            </a>
                            <a
                              href={url}
                              download={attachment.name}
                              className="text-primary hover:underline flex items-center gap-1"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Download className="h-3 w-3" />
                              Download
                            </a>
                          </div>
                        )}
                        {!url && loadingAttachments && (
                          <span className="text-muted-foreground shrink-0">Loading...</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
