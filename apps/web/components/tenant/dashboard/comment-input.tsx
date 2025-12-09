"use client";

import {
  COMMENT_ATTACHMENT_ACCEPTED_MIME_TYPES,
  COMMENT_ATTACHMENT_MAX_FILE_SIZE,
} from "@boost/config";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import clsx from "clsx";
import { Button } from "components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "components/ui/popover";
import {
  Bold,
  Italic,
  LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Paperclip,
  Send,
  Smile,
  X,
} from "lucide-react";
import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

// ---- Component ----
type AttachmentStatus = "uploading" | "success" | "error";

type Attachment = {
  id: string; // temporary ID for tracking
  s3Key?: string;
  md5Hash?: string;
  name: string;
  mime: string;
  size: number;
  status: AttachmentStatus;
  error?: string;
};

export default function CommentInput({
  initialContent,
  onSubmit,
  disabled,
  placeholder = "Write a comment…",
  maxHeight = 220,
  submissionId,
  attachmentUploadUrl,
}: {
  initialContent?: any;
  onSubmit?: (payload: {
    contentJson: any;
    plainText: string;
    markdown?: string;
    attachments: Array<{
      s3Key: string;
      md5Hash: string;
      name: string;
      mime: string;
      size: number;
    }>;
  }) => Promise<void> | void;
  disabled?: boolean;
  placeholder?: string;
  maxHeight?: number;
  submissionId: string;
  attachmentUploadUrl?: string;
}) {
  const [openEmoji, setOpenEmoji] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);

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

      Placeholder.configure({
        placeholder,
      }),
    ],
    immediatelyRender: false,
    content: initialContent ?? "",
    editorProps: {
      attributes: {
        class: "prose max-w-none focus:outline-none px-3 py-2 leading-tight ",
      },
      handlePaste: (_view, e) => {
        const files = Array.from(e.clipboardData?.files || []);
        if (files.length > 0) {
          void uploadFiles(files);
          return true;
        }
        return false;
      },
    },
  });

  // ---- uploads ----
  const uploadFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;

      // Check if adding these files would exceed the limit
      const currentCount = attachments.length;
      const newFiles = files.slice(0, Math.max(0, 5 - currentCount));
      if (files.length > newFiles.length) {
        toast.error("Maximum 5 attachments allowed per comment");
        if (newFiles.length === 0) return;
      }

      // Validate file sizes
      const oversizedFiles = newFiles.filter((f) => f.size > COMMENT_ATTACHMENT_MAX_FILE_SIZE);
      if (oversizedFiles.length > 0) {
        toast.error(
          `File${oversizedFiles.length > 1 ? "s" : ""} too large. Maximum size is ${
            COMMENT_ATTACHMENT_MAX_FILE_SIZE / (1024 * 1024)
          }MB.`
        );
        return;
      }

      // Add files with uploading status
      const newAttachments: Attachment[] = newFiles.map((file, idx) => ({
        id: `temp-${Date.now()}-${idx}`,
        name: file.name,
        mime: file.type,
        size: file.size,
        status: "uploading" as AttachmentStatus,
      }));

      setAttachments((prev) => [...prev, ...newAttachments]);

      // Upload each file to S3
      await Promise.all(
        newAttachments.map(async (attachment, idx) => {
          const file = newFiles[idx];
          try {
            const formData = new FormData();
            formData.append("file", file);

            const uploadUrl = attachmentUploadUrl || `/api/submissions/${submissionId}/attachments`;
            const response = await fetch(uploadUrl, {
              method: "POST",
              body: formData,
            });

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Upload failed" }));
              throw new Error(errorData.error || "Upload failed");
            }

            const result = await response.json();
            if (!result.success) {
              throw new Error(result.error || "Upload failed");
            }

            // Update attachment with success status
            setAttachments((prev) =>
              prev.map((a) =>
                a.id === attachment.id
                  ? {
                      ...a,
                      s3Key: result.s3Key,
                      md5Hash: result.md5Hash,
                      status: "success" as AttachmentStatus,
                    }
                  : a
              )
            );
          } catch (error) {
            // Update attachment with error status
            setAttachments((prev) =>
              prev.map((a) =>
                a.id === attachment.id
                  ? {
                      ...a,
                      status: "error" as AttachmentStatus,
                      error: error instanceof Error ? error.message : "Upload failed",
                    }
                  : a
              )
            );
            toast.error(
              `Failed to upload ${file.name}: ${
                error instanceof Error ? error.message : "Unknown error"
              }`
            );
          }
        })
      );
    },
    [attachments.length, submissionId, attachmentUploadUrl]
  );

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      // Check for files that exceed size limit
      const oversizedFiles = acceptedFiles.filter((f) => f.size > COMMENT_ATTACHMENT_MAX_FILE_SIZE);
      if (oversizedFiles.length > 0) {
        toast.error(
          `File${oversizedFiles.length > 1 ? "s" : ""} too large. Maximum size is ${
            COMMENT_ATTACHMENT_MAX_FILE_SIZE / (1024 * 1024)
          }MB.`
        );
        return;
      }

      // Filter out oversized files
      const validFiles = acceptedFiles.filter((f) => f.size <= COMMENT_ATTACHMENT_MAX_FILE_SIZE);
      if (validFiles.length > 0) {
        await uploadFiles(validFiles);
      } else if (acceptedFiles.length > 0) {
        // Some files were rejected due to size
        toast.error(
          `File${acceptedFiles.length > 1 ? "s" : ""} too large. Maximum size is ${
            COMMENT_ATTACHMENT_MAX_FILE_SIZE / (1024 * 1024)
          }MB.`
        );
      }
    },
    [uploadFiles]
  );
  const { getRootProps, isDragActive } = useDropzone({
    onDrop,
    noClick: true, // Prevent clicking from opening file dialog
    noKeyboard: true, // Prevent keyboard from opening file dialog
    maxSize: COMMENT_ATTACHMENT_MAX_FILE_SIZE,
  });

  async function handleSubmit() {
    if (!editor) return;
    const contentJson = editor.getJSON();
    const plainText = editor.getText().trim();
    if (!plainText && attachments.length === 0) return;

    // Check if any uploads are still in progress
    const hasUploading = attachments.some((a) => a.status === "uploading");
    if (hasUploading) {
      toast.error("Please wait for all attachments to finish uploading");
      return;
    }

    // Check if any uploads failed
    const hasErrors = attachments.some((a) => a.status === "error");
    if (hasErrors) {
      toast.error("Please remove failed attachments or retry uploading them");
      return;
    }

    // Only include successfully uploaded attachments
    const successfulAttachments = attachments
      .filter((a) => a.status === "success" && a.s3Key && a.md5Hash)
      .map((a) => ({
        s3Key: a.s3Key!,
        md5Hash: a.md5Hash!,
        name: a.name,
        mime: a.mime,
        size: a.size,
      }));

    await onSubmit?.({
      contentJson,
      plainText,
      attachments: successfulAttachments,
    });

    setAttachments([]);
    editor.commands.clearContent(true);
  }

  if (!editor) return null;

  return (
    <div
      {...getRootProps()}
      className={clsx(
        "rounded-lg border bg-background shadow-sm transition",
        isDragActive && "ring-2 ring-primary"
      )}
    >
      <div className="p-2">
        <div className="relative rounded-lg bg-muted/30" style={{ maxHeight, overflowY: "auto" }}>
          <EditorContent editor={editor} />
        </div>

        {!!attachments.length && (
          <div className="mt-2 flex flex-wrap gap-2">
            {attachments.map((a) => (
              <div
                key={a.id}
                className={clsx(
                  "group relative flex items-center gap-2 text-xs border rounded-lg px-2 py-1",
                  a.status === "uploading" && "bg-blue-50 border-blue-200",
                  a.status === "success" && "bg-muted/50",
                  a.status === "error" && "bg-red-50 border-red-200"
                )}
              >
                {a.status === "uploading" ? (
                  <Loader2 className="h-3 w-3 text-blue-600 animate-spin" />
                ) : a.status === "error" ? (
                  <X className="h-3 w-3 text-red-600" />
                ) : (
                  <Paperclip className="h-3 w-3 text-muted-foreground" />
                )}
                <span className="max-w-[200px] truncate">{a.name}</span>
                {a.status === "error" && a.error && (
                  <span className="text-red-600 text-[10px] max-w-[150px] truncate" title={a.error}>
                    {a.error}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAttachments((prev) => prev.filter((att) => att.id !== a.id));
                  }}
                  className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                  aria-label="Remove attachment"
                  disabled={a.status === "uploading"}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleBold().run()}
              ariaLabel="Bold"
            >
              <Bold className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleItalic().run()}
              ariaLabel="Italic"
            >
              <Italic className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => {
                const url = prompt("Paste link:");
                if (!url) return;
                editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
              }}
              ariaLabel="Link"
            >
              <LinkIcon className="h-4 w-4" />
            </ToolbarButton>

            <Popover open={openEmoji} onOpenChange={setOpenEmoji}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Emoji"
                  className="p-1.5 rounded-lg hover:bg-gray-200 cursor-pointer"
                >
                  <Smile className="h-4 w-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="p-0 w-auto" align="start">
                <Picker
                  data={data}
                  onEmojiSelect={(e: any) => {
                    editor.chain().focus().insertContent(e.native).run();
                    setOpenEmoji(false);
                  }}
                />
              </PopoverContent>
            </Popover>

            <ToolbarButton
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              ariaLabel="Bullet list"
            >
              <List className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              ariaLabel="Numbered list"
            >
              <ListOrdered className="h-4 w-4" />
            </ToolbarButton>

            <label className="ml-1 inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg hover:bg-gray-200 cursor-pointer">
              <Paperclip className="h-4 w-4" />
              <input
                type="file"
                className="hidden"
                multiple
                accept={COMMENT_ATTACHMENT_ACCEPTED_MIME_TYPES.join(",")}
                onChange={(e) => {
                  const files = Array.from(e.currentTarget.files || []);
                  if (files.length > 0) {
                    void uploadFiles(files);
                  }
                  // Reset input so same file can be selected again
                  e.target.value = "";
                }}
              />
              Attach
            </label>
          </div>

          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={
              disabled ||
              attachments.some((a) => a.status === "uploading") ||
              attachments.some((a) => a.status === "error")
            }
            className="gap-2"
          >
            Send
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  ariaLabel,
  children,
}: {
  onClick?: () => void;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className="p-1.5 rounded-lg hover:bg-gray-200 cursor-pointer"
    >
      {children}
    </button>
  );
}
