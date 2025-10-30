import { appEnvSchema } from "@boost/config/web";
import { auth } from "auth";
import { NextRequest, NextResponse } from "next/server";
import { getS3Object } from "services/aws/s3";

/**
 * Serve a journey PDF from S3 to admin users.
 *
 * Validates an authenticated admin session, retrieves `journeys/{journeyId}/results.pdf`
 * from the configured S3 bucket, and returns the PDF with appropriate headers.
 *
 * @param params - Promise resolving to an object with `journeyId`, used to locate the PDF in S3.
 * @returns On success, an HTTP 200 response containing the PDF with `Content-Type: application/pdf`,
 * `Content-Disposition: inline; filename="journey-<first-8-chars>.pdf"`, caching and nosniff headers.
 * On error, a JSON response `{ success: false, error: string }` with one of:
 * - 401 if authentication is missing
 * - 403 if the user is not an admin
 * - 404 if the PDF is not found
 * - 500 for configuration or unexpected failures
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ journeyId: string }> }
) {
  try {
    const { journeyId } = await params;

    // Check authentication
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Check if user is admin
    if (!session.user.isAdmin) {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
    if (!bucketName) {
      return NextResponse.json(
        { success: false, error: "S3 bucket not configured" },
        { status: 500 }
      );
    }

    const s3Key = `journeys/${journeyId}/results.pdf`;

    // Download file directly from S3
    const result = await getS3Object({
      bucketName,
      key: s3Key,
    });

    if (!result.success || !result.body) {
      return NextResponse.json(
        { success: false, error: result.error || "PDF not found" },
        { status: 404 }
      );
    }

    // Return the PDF with inline content disposition
    return new NextResponse(result.body as any, {
      status: 200,
      headers: {
        "Content-Type": result.contentType ?? "application/pdf",
        "Content-Disposition": `inline; filename="journey-${journeyId.slice(0, 8)}.pdf"`,
        "Cache-Control": result.cacheControl ?? "private, max-age=3600",
        ...(result.etag ? { ETag: `"${result.etag}"` } : {}),
        ...(result.lastModified
          ? { "Last-Modified": result.lastModified.toUTCString() }
          : {}),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Error fetching PDF:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch PDF",
      },
      { status: 500 }
    );
  }
}