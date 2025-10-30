import { appEnvSchema } from "@boost/config/web";
import archiver from "archiver";
import { auth } from "auth";
import { NextRequest, NextResponse } from "next/server";
import { getS3Object } from "services/aws/s3";

/**
 * Export multiple journey PDFs as a ZIP file.
 *
 * Accepts a POST request with an array of journey IDs in the request body.
 * Fetches the corresponding PDFs from S3 and bundles them into a downloadable ZIP file.
 *
 * @param req - The incoming Next.js request containing the journey IDs
 * @returns A ZIP file containing all the requested PDFs, or an error response
 */
export async function POST(req: NextRequest) {
  try {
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

    const { journeyIds } = await req.json();

    if (!Array.isArray(journeyIds) || journeyIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "journeyIds must be a non-empty array" },
        { status: 400 }
      );
    }

    const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
    if (!bucketName) {
      return NextResponse.json(
        { success: false, error: "S3 bucket not configured" },
        { status: 500 }
      );
    }

    // Create a ZIP archive
    const archive = archiver("zip", {
      zlib: { level: 9 }, // Maximum compression
    });

    // Create a Web ReadableStream to stream archive output to the client
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        archive.on("data", (chunk) => controller.enqueue(new Uint8Array(chunk)));
        archive.on("end", () => controller.close());
        archive.on("error", (err) => controller.error(err));
      },
    });

    // Track successful and failed downloads
    const results = {
      successful: 0,
      failed: 0,
      errors: [] as string[],
    };

    // Process each journey ID
    const downloadPromises = journeyIds.map(async (journeyId: string) => {
      try {
        const s3Key = `journeys/${journeyId}/results.pdf`;

        const result = await getS3Object({
          bucketName,
          key: s3Key,
        });

        if (!result.success || !result.body) {
          results.failed++;
          results.errors.push(
            `Failed to fetch PDF for journey ${journeyId}: ${result.error || "PDF not found"}`
          );
          return;
        }

        // Add the PDF to the ZIP archive
        archive.append(result.body as any, {
          name: `journey-${journeyId.slice(0, 8)}.pdf`,
        });

        results.successful++;
      } catch (error) {
        results.failed++;
        results.errors.push(
          `Error processing journey ${journeyId}: ${
            error instanceof Error ? error.message : "Unknown error"
          }`
        );
      }
    });

    // Wait for all downloads to complete
    await Promise.all(downloadPromises);

    // If no PDFs were successfully downloaded, return an error
    if (results.successful === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No PDFs could be downloaded",
          details: results.errors,
        },
        { status: 404 }
      );
    }

    // Add a summary file to the ZIP if there were any failures
    if (results.failed > 0) {
      const summaryContent = `Export Summary
================
Successfully exported: ${results.successful} PDFs
Failed to export: ${results.failed} PDFs

Errors:
${results.errors.map((error) => `- ${error}`).join("\n")}
`;
      archive.append(summaryContent, { name: "export-summary.txt" });
    }

    // Finalize the archive (this triggers streaming to the client)
    void archive.finalize();

    // Return the ZIP file as a stream
    return new NextResponse(stream as any, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="journeys-admin-export-${new Date()
          .toISOString()
          .slice(0, 10)}.zip"`,
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Error in bulk export route:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create bulk export",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
