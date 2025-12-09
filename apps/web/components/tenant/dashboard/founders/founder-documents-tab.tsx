"use client";

import type { FounderDocument } from "@boost/types";
import { getFounderDocuments } from "app/actions/founders/getFounderDocuments";
import { uploadFounderDocument } from "app/actions/founders/uploadFounderDocument";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { Download, File, Upload } from "lucide-react";
import { isErr } from "models/error/utils";
import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

interface FounderDocumentsTabProps {
  founderProfileId: string;
  tenantSlug: string;
}

export function FounderDocumentsTab({ founderProfileId, tenantSlug }: FounderDocumentsTabProps) {
  const [documents, setDocuments] = useState<
    (FounderDocument & { uploaded_by_user_name?: string | null })[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const loadDocuments = async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
    }
    const result = await getFounderDocuments({
      tenantSlug,
      founderProfileId,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to load documents");
      if (showLoading) {
        setIsLoading(false);
      }
      return;
    }

    setDocuments(result.data.documents);
    if (showLoading) {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDocuments(true);
  }, [tenantSlug, founderProfileId]);

  const uploadFile = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`/api/founders/${founderProfileId}/documents`, {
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

      // Save document record
      const uploadResult = await uploadFounderDocument({
        tenantSlug,
        founderProfileId,
        document: {
          name: result.name,
          s3_key: result.s3Key,
          mime_type: result.mime,
          size_bytes: result.size.toString(),
          md5_hash: result.md5Hash,
        },
      });

      if (isErr(uploadResult)) {
        toast.error(uploadResult.error.message || "Failed to save document record");
        return;
      }

      toast.success("Document uploaded successfully");

      // Optimistically add document to list
      if (uploadResult.data?.document) {
        setDocuments((prev) => [uploadResult.data.document, ...prev]);
      } else {
        // Fallback: refresh silently
        void loadDocuments(false);
      }
    } catch (error) {
      toast.error(
        `Failed to upload document: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    } finally {
      setIsUploading(false);
    }
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        await uploadFile(file);
      }
    },
    [founderProfileId, tenantSlug]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: isUploading,
    maxSize: 10 * 1024 * 1024, // 10MB
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
      "text/csv": [".csv"],
    },
  });

  const formatFileSize = (bytes: string | number) => {
    const numBytes = typeof bytes === "string" ? parseInt(bytes) : bytes;
    if (numBytes < 1024) return `${numBytes} B`;
    if (numBytes < 1024 * 1024) return `${(numBytes / 1024).toFixed(1)} KB`;
    return `${(numBytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Documents</h2>
        <p className="text-sm text-muted-foreground">
          Upload and manage documents for this founder
        </p>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-muted-foreground/50"
        } ${isUploading ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <input {...getInputProps()} />
        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm font-medium mb-1">
          {isDragActive ? "Drop files here" : "Drag & drop files here"}
        </p>
        <p className="text-xs text-muted-foreground">
          or click to select files (max 10MB per file)
        </p>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground text-center py-8">Loading documents...</p>
          </CardContent>
        </Card>
      ) : documents.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground text-center py-8">
              No documents found. Upload a document to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Uploaded Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <File className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{doc.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(doc.size_bytes)}
                        </p>
                        {doc.document_type && (
                          <>
                            <span className="text-xs text-muted-foreground">•</span>
                            <Badge variant="secondary" className="text-xs">
                              {doc.document_type}
                            </Badge>
                          </>
                        )}
                        <span className="text-xs text-muted-foreground">•</span>
                        <p className="text-xs text-muted-foreground">
                          {new Date(doc.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/api/founders/${founderProfileId}/documents?s3Key=${encodeURIComponent(
                          doc.s3_key
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
