import { appEnvSchema } from "@boost/config/web";
import { JourneySessionId } from "@boost/types";
import { checkS3ObjectExists, getS3PresignedUrl } from "services/aws/s3";

/**
 * Produce a presigned S3 URL for a journey's results PDF.
 *
 * Verifies the PDF exists in the configured assets S3 bucket before requesting a presigned URL.
 *
 * @param journeySessionId - Identifier for the journey session; used to locate the PDF at `journeys/{journeySessionId}/results.pdf`
 * @param expiresIn - Expiry time in seconds for the presigned URL (default: 3600)
 * @returns `{ success: true, url }` when a presigned URL was generated; `{ success: false, error }` otherwise
 */
export async function getPDFPresignedUrl({
  journeySessionId,
  expiresIn = 3600, // 1 hour default
}: {
  journeySessionId: JourneySessionId;
  expiresIn?: number;
}): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
    if (!bucketName) {
      return { success: false, error: "S3 bucket not configured" };
    }

    const s3Key = `journeys/${journeySessionId}/results.pdf`;

    const exists = await checkS3ObjectExists({
      bucketName,
      key: s3Key,
    });

    if (!exists.exists) {
      return { success: false, error: "PDF not found in S3" };
    }

    const result = await getS3PresignedUrl({
      bucketName,
      key: s3Key,
      expiresIn,
    });

    if (!result.success) {
      throw new Error(result.error || "Failed to generate presigned URL");
    }

    const presignedUrl = result.url!;

    return { success: true, url: presignedUrl };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}