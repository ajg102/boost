import { appEnvSchema } from "@boost/config/web";
import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getS3PresignedUrl, uploadToS3 } from "services/aws/s3";

const RESOURCE_MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const RESOURCE_ACCEPTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "video/mp4",
  "video/mpeg",
  "video/quicktime",
] as const;

function sanitizeFilenameForHeader(filename: string): string {
  return filename.replace(/[^\w\s.-]/g, "_").replace(/\s+/g, "_");
}

/**
 * POST: Uploads a file for a tenant resource to S3.
 * Form data: file - The file to upload
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ tenantSlug: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tenantSlug } = await params;

    // Verify tenant exists and user has permission
    const db = knex();
    const dao = initDao(db);
    const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    // Check editor permissions
    const openfga = new OpenFgaDao();
    const canEdit = await openfga.check({
      user: user(session.user.id),
      relation: "editor",
      object: obj("tenant", tenant.id),
    });

    if (!canEdit) {
      return NextResponse.json(
        { error: "You do not have permission to upload resources" },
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
    if (!(RESOURCE_ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type)) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
    }

    // Validate file size
    if (file.size > RESOURCE_MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: `File too large. Maximum size is ${RESOURCE_MAX_FILE_SIZE / (1024 * 1024)}MB`,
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
    // Format: tenants/{tenantId}/resources/{md5}-{originalName}
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const s3Key = `tenants/${tenant.id}/resources/${md5Hash}-${sanitizedName}`;

    // Determine content disposition based on file type
    const isInlineType = file.type.startsWith("image/") || file.type === "application/pdf";
    const dispositionType = isInlineType ? "inline" : "attachment";
    const contentDisposition = `${dispositionType}; filename=${sanitizeFilenameForHeader(
      file.name
    )}`;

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

    // Generate presigned URL for immediate access
    const urlResult = await getS3PresignedUrl({
      bucketName,
      key: s3Key,
      expiresIn: 3600 * 24 * 7, // 7 days
    });

    // Return the S3 key, URL, and metadata
    return NextResponse.json({
      success: true,
      s3Key,
      s3Url: urlResult.success ? urlResult.url : null,
      md5Hash,
      name: file.name,
      mime: file.type,
      size: file.size,
    });
  } catch (error) {
    console.error("Resource upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
