import { appEnvSchema } from "@boost/config/web";
import { JourneySessionId } from "@boost/types";
import { checkS3ObjectExists, getS3PresignedUrl } from "services/aws/s3";

/**
 * Generate a presigned S3 URL for a journey's results PDF.
 *
 * Uses the ASSETS_BUCKET_NAME environment variable and the key `journeys/{journeySessionId}/results.pdf`.
 * The function verifies the object exists in S3 before requesting a presigned URL.
 *
 * @param journeySessionId - Journey session identifier used to build the S3 key
 * @param expiresIn - URL expiry time in seconds (default: 3600)
 * @returns An object with `success: true` and `url` when a presigned URL was generated;
 *          on failure returns `success: false` and an `error` message. Common error messages:
 *          - "S3 bucket not configured" (missing ASSETS_BUCKET_NAME)
 *          - "PDF not found in S3" (object does not exist)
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
