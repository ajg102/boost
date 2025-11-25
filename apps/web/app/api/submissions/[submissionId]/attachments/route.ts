import {
  COMMENT_ATTACHMENT_ACCEPTED_MIME_TYPES,
  COMMENT_ATTACHMENT_MAX_FILE_SIZE,
} from "@boost/config";
import { appEnvSchema } from "@boost/config/web";
import { knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getS3ObjectMetadata, getS3PresignedUrl, uploadToS3 } from "services/aws/s3";

/**
 * Sanitizes a filename for use in Content-Disposition headers.
 * Returns both a safe ASCII filename and an RFC 5987 encoded filename* parameter.
 *
 * @param filename - The original filename
 * @returns A Content-Disposition filename value with both ASCII and UTF-8 encoded versions
 */
function sanitizeFilenameForHeader(filename: string): string {
  // Remove/replace CR, LF, and double quotes to prevent header injection
  let sanitized = filename
    .replace(/[\r\n]/g, "") // Remove CR/LF
    .replace(/"/g, "'") // Replace double quotes with single quotes
    .trim();

  // Limit length to prevent excessively long filenames (255 bytes is a common limit)
  // We'll use 200 characters to be safe, accounting for encoding overhead
  if (sanitized.length > 200) {
    const ext = sanitized.includes(".") ? sanitized.substring(sanitized.lastIndexOf(".")) : "";
    const nameWithoutExt = sanitized.substring(0, sanitized.lastIndexOf(".") || sanitized.length);
    sanitized = nameWithoutExt.substring(0, 200 - ext.length) + ext;
  }

  // If sanitized name is empty, use a safe default
  if (!sanitized || sanitized.length === 0) {
    sanitized = "attachment.bin";
  }

  // Create safe ASCII filename (only printable ASCII characters)
  const asciiFilename = sanitized.replace(/[^\x20-\x7E]/g, "_");

  // RFC 5987 encoding for UTF-8 filenames
  // Format: filename="ascii"; filename*=UTF-8''encoded
  const utf8Encoded = encodeURIComponent(sanitized).replace(/'/g, "%27");

  // If the ASCII version is the same as the original (no special chars), just use it
  if (asciiFilename === sanitized) {
    return `filename="${asciiFilename}"`;
  }

  // Return both ASCII and UTF-8 encoded versions
  return `filename="${asciiFilename}"; filename*=UTF-8''${utf8Encoded}`;
}

/**
 * GET: Generates a presigned URL for downloading a comment attachment from S3.
 * Query parameter: s3Key - The S3 key of the attachment
 *
 * POST: Uploads a comment attachment to S3.
 * Form data: file - The file to upload
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { submissionId } = await params;
    const { searchParams } = new URL(req.url);
    const s3Key = searchParams.get("s3Key");

    if (!s3Key) {
      return NextResponse.json({ error: "s3Key query parameter is required" }, { status: 400 });
    }

    // Verify form submission exists and user has permission
    const db = knex();
    const formSubmission = await db("form_submission").where("id", submissionId).first();

    if (!formSubmission) {
      return NextResponse.json({ error: "Form submission not found" }, { status: 404 });
    }

    // Check viewer permissions for the tenant
    const openfga = new OpenFgaDao();
    const canView = await openfga.check({
      user: user(session.user.id),
      relation: "viewer",
      object: obj("tenant", formSubmission.tenant_id),
    });

    if (!canView) {
      return NextResponse.json(
        { error: "You do not have permission to view attachments" },
        { status: 403 }
      );
    }

    const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
    if (!bucketName) {
      return NextResponse.json({ error: "S3 bucket not configured" }, { status: 500 });
    }

    // Decode the S3 key (it may be URL encoded)
    const decodedS3Key = decodeURIComponent(s3Key);

    // Verify the S3 key belongs to the requested submission
    // This prevents cross-tenant data leakage by ensuring users can't access
    // attachments from other submissions by guessing S3 keys
    const expectedPrefix = `submissions/${submissionId}/attachments/`;
    if (!decodedS3Key.startsWith(expectedPrefix)) {
      return NextResponse.json(
        { error: "Invalid attachment key for this submission" },
        { status: 403 }
      );
    }

    // Get object metadata to determine content disposition and get ETag
    const metadata = await getS3ObjectMetadata({
      bucketName,
      key: decodedS3Key,
    });

    if (!metadata.success) {
      return NextResponse.json(
        { error: metadata.error || "Failed to get object metadata" },
        { status: 404 }
      );
    }

    // Handle conditional GET requests using If-None-Match header
    if (metadata.etag) {
      const ifNoneMatch = req.headers.get("if-none-match");
      if (ifNoneMatch) {
        // Normalize the ETag by stripping quotes (ETags are stored unquoted in metadata)
        const normalizedIfNoneMatch = ifNoneMatch.replace(/^"|"$/g, "");
        if (normalizedIfNoneMatch === metadata.etag) {
          // Resource hasn't changed, return 304 Not Modified
          return new NextResponse(null, {
            status: 304,
            headers: {
              ETag: `"${metadata.etag}"`,
            },
          });
        }
      }
    }

    // Override content disposition to inline if it's not already inline
    // This ensures "Open" links display in browser instead of downloading
    const isAlreadyInline = metadata.contentDisposition?.startsWith("inline");
    const filenameFromKey = decodedS3Key.split("/").pop() || "attachment.bin";
    const responseContentDisposition = isAlreadyInline
      ? undefined
      : `inline; ${sanitizeFilenameForHeader(filenameFromKey)}`;

    const result = await getS3PresignedUrl({
      bucketName,
      key: decodedS3Key,
      expiresIn: 3600, // 1 hour
      responseContentDisposition,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to generate presigned URL" },
        { status: 500 }
      );
    }

    // Return URL with ETag for caching
    return NextResponse.json(
      {
        success: true,
        url: result.url,
        etag: metadata.etag,
        expiresIn: 3600,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=3600",
          ...(metadata.etag ? { ETag: `"${metadata.etag}"` } : {}),
        },
      }
    );
  } catch (error) {
    console.error("Presigned URL generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { submissionId } = await params;

    // Verify form submission exists and user has permission
    const db = knex();
    const formSubmission = await db("form_submission").where("id", submissionId).first();

    if (!formSubmission) {
      return NextResponse.json({ error: "Form submission not found" }, { status: 404 });
    }

    // Check editor permissions
    const openfga = new OpenFgaDao();
    const canEdit = await openfga.check({
      user: user(session.user.id),
      relation: "editor",
      object: obj("tenant", formSubmission.tenant_id),
    });

    if (!canEdit) {
      return NextResponse.json(
        { error: "You do not have permission to add attachments" },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const fileEntry = formData.get("file");

    if (!fileEntry || !(fileEntry instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const file = fileEntry;

    // Validate file type
    if (!(COMMENT_ATTACHMENT_ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type)) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
    }

    // Validate file size
    if (file.size > COMMENT_ATTACHMENT_MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: `File too large. Maximum size is ${
            COMMENT_ATTACHMENT_MAX_FILE_SIZE / (1024 * 1024)
          }MB`,
        },
        { status: 400 }
      );
    }

    const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
    if (!bucketName) {
      return NextResponse.json({ error: "S3 bucket not configured" }, { status: 500 });
    }

    // Read file buffer and compute MD5 hash
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const md5Hash = crypto.createHash("md5").update(buffer).digest("hex");

    // Create S3 key using MD5 hash for deduplication
    // Format: submissions/{submissionId}/attachments/{md5}-{originalName}
    // Note: MD5 is used here only for deduplication, not for security purposes
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const s3Key = `submissions/${submissionId}/attachments/${md5Hash}-${sanitizedName}`;

    // Determine content disposition based on file type
    // Images and PDFs should be inline (openable in browser), others should be attachments
    const isInlineType = file.type.startsWith("image/") || file.type === "application/pdf";
    const dispositionType = isInlineType ? "inline" : "attachment";
    const contentDisposition = `${dispositionType}; ${sanitizeFilenameForHeader(file.name)}`;

    // Upload to S3
    const uploadResult = await uploadToS3({
      bucketName,
      key: s3Key,
      body: buffer,
      contentType: file.type,
      contentDisposition,
    });

    if (!uploadResult.success) {
      return NextResponse.json(
        { error: uploadResult.error || "Failed to upload file" },
        { status: 500 }
      );
    }

    // Return the S3 key and metadata
    // The client will need to generate presigned URLs for access
    return NextResponse.json({
      success: true,
      s3Key,
      md5Hash,
      name: file.name,
      mime: file.type,
      size: file.size,
    });
  } catch (error) {
    console.error("Attachment upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
