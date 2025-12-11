import { HeadObjectCommand } from "@aws-sdk/client-s3";
import { appEnvSchema } from "@boost/config/web";
import { initDao, knex, TenantResource } from "@boost/db";
import { NextRequest, NextResponse } from "next/server";
import { getS3Client, getS3PresignedUrl } from "services/aws/s3";

/**
 * GET: Generates a presigned URL for downloading a public resource from S3.
 * No authentication required - this is for public resources only.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ tenantSlug: string; resourceId: string }> }
) {
  try {
    const { tenantSlug, resourceId } = await params;

    // Verify tenant exists
    const db = knex();
    const dao = initDao(db);
    const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    // Verify resource exists, is public, and belongs to the tenant
    const resource = await db<TenantResource>("tenant_resource")
      .where("id", resourceId)
      .where("tenant_id", tenant.id)
      .where("is_public", true)
      .where("is_archived", false)
      .first();

    if (!resource) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    // Only allow downloads for S3 resources
    if (!resource.s3_key) {
      return NextResponse.json(
        { error: "This resource does not have a downloadable file" },
        { status: 400 }
      );
    }

    const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
    if (!bucketName) {
      return NextResponse.json({ error: "S3 bucket not configured" }, { status: 500 });
    }

    // Decode the S3 key (it may be URL encoded)
    const decodedS3Key = decodeURIComponent(resource.s3_key);

    // Check for path traversal attempts
    if (decodedS3Key.includes("..") || decodedS3Key.includes("\0")) {
      return NextResponse.json({ error: "Invalid resource path" }, { status: 403 });
    }

    // Verify the S3 key belongs to the tenant
    const expectedPrefix = `tenants/${tenant.id}/resources/`;
    if (!decodedS3Key.startsWith(expectedPrefix)) {
      return NextResponse.json({ error: "Invalid resource path for this tenant" }, { status: 403 });
    }

    // Verify the file exists in S3
    const s3Client = getS3Client();
    try {
      await s3Client.send(new HeadObjectCommand({ Bucket: bucketName, Key: decodedS3Key }));
    } catch (error) {
      return NextResponse.json({ error: "Resource file not found" }, { status: 404 });
    }

    // Determine content disposition based on file type
    const isInlineType =
      resource.mime_type?.startsWith("image/") || resource.mime_type === "application/pdf";
    const dispositionType = isInlineType ? "inline" : "attachment";
    const filename = resource.file_name || "resource";
    const contentDisposition = `${dispositionType}; filename="${filename.replace(
      /[^a-zA-Z0-9.-]/g,
      "_"
    )}"`;

    // Generate presigned URL
    const url = await getS3PresignedUrl({
      bucketName,
      key: decodedS3Key,
      expiresIn: 900, // 15 minutes
      responseContentDisposition: contentDisposition,
    });

    if (!url.success || !url.url) {
      return NextResponse.json({ error: "Failed to generate download URL" }, { status: 500 });
    }

    // Redirect to the presigned URL
    return NextResponse.redirect(url.url);
  } catch (error) {
    console.error("Resource download error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
