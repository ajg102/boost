import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { fromIni } from "@aws-sdk/credential-provider-ini";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Create a singleton S3 client instance
let s3Client: S3Client | null = null;

/**
 * Retrieve the shared singleton S3 client, initializing it on first call.
 *
 * The client is configured with the region from `AWS_REGION` (defaults to `"us-east-1"`).
 * If `AWS_PROFILE` is set, credentials are loaded from that profile via `fromIni`.
 *
 * @returns The shared `S3Client` instance.
 */
export function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: process.env.AWS_REGION || "us-east-1",
      maxAttempts: 4,
      ...(process.env.AWS_PROFILE
        ? { credentials: fromIni({ profile: process.env.AWS_PROFILE }) }
        : {}),
    });
  }
  return s3Client;
}

/**
 * Uploads an object to an S3 bucket.
 *
 * Uploads the provided `body` to the specified `bucketName` and `key`, and sets optional
 * `Content-Type` and `Content-Disposition` metadata on the object.
 *
 * @param bucketName - Target S3 bucket name.
 * @param key - Object key (path) within the bucket.
 * @param body - Payload to upload (Buffer, Uint8Array, or string).
 * @param contentType - Optional Content-Type header for the object.
 * @param contentDisposition - Optional Content-Disposition header for the object.
 * @param tags - Optional tags for the object.
 * @returns An object with `success: true` on success; on failure `success: false` and `error` contains the error message.
 */
export async function uploadToS3({
  bucketName,
  key,
  body,
  contentType,
  contentDisposition,
  cacheControl,
  tags,
}: {
  bucketName: string;
  key: string;
  body: Buffer | Uint8Array | string;
  contentType?: string;
  contentDisposition?: string;
  cacheControl?: string;
  tags?: string; // formatted as "key=value,key=value"
}): Promise<{ success: true; etag?: string } | { success: false; error: string }> {
  try {
    const client = getS3Client();
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: body,
      ContentType: contentType,
      ContentDisposition: contentDisposition,
      CacheControl: cacheControl,
      Tagging: tags,
    });

    const response = await client.send(command);
    const etag = response.ETag ? response.ETag.replace(/"/g, "") : undefined;
    return { success: true, etag };
  } catch (error) {
    console.error("S3 upload error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Generate a presigned GET URL for accessing an S3 object.
 *
 * @param bucketName - Name of the S3 bucket containing the object.
 * @param key - Object key (path) in the bucket.
 * @param expiresIn - Time in seconds before the presigned URL expires (default: 3600).
 * @param responseContentDisposition - Optional override for Content-Disposition header (e.g., "inline" or "attachment").
 * @returns An object with `success: true` and `url` when generation succeeds, or `success: false` and `error` with a human-readable message on failure.
 */
export async function getS3PresignedUrl({
  bucketName,
  key,
  expiresIn = 3600,
  responseContentDisposition,
}: {
  bucketName: string;
  key: string;
  expiresIn?: number;
  responseContentDisposition?: string;
}): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const client = getS3Client();
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
      ResponseContentDisposition: responseContentDisposition,
    });

    const presignedUrl = await getSignedUrl(client, command, {
      expiresIn,
    });

    return { success: true, url: presignedUrl };
  } catch (error) {
    console.error("S3 presigned URL generation error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Get object metadata from S3.
 *
 * @param bucketName - The name of the S3 bucket containing the object.
 * @param key - The object key (path) within the bucket.
 * @returns An object with metadata including ETag, ContentDisposition, ContentType, etc.
 */
export async function getS3ObjectMetadata({
  bucketName,
  key,
}: {
  bucketName: string;
  key: string;
}): Promise<{
  success: boolean;
  etag?: string;
  contentDisposition?: string;
  contentType?: string;
  error?: string;
}> {
  try {
    const client = getS3Client();
    const command = new HeadObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    const response = await client.send(command);
    const etag = response.ETag ? response.ETag.replace(/"/g, "") : undefined;

    return {
      success: true,
      etag,
      contentDisposition: response.ContentDisposition,
      contentType: response.ContentType,
    };
  } catch (error) {
    const metadata =
      typeof error === "object" && error
        ? (error as {
            $metadata?: { httpStatusCode?: number };
            name?: string;
            Code?: string;
          })
        : undefined;
    if (
      metadata?.$metadata?.httpStatusCode === 404 ||
      metadata?.name === "NotFound" ||
      metadata?.name === "NoSuchKey" ||
      metadata?.Code === "NotFound"
    ) {
      return {
        success: false,
        error: "Object not found",
      };
    }

    console.error("S3 object metadata error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Determine whether an object exists in an S3 bucket.
 *
 * Returns `{ exists: true }` when the object is present. If the object is missing (HTTP 404 or known not-found error codes/names) returns `{ exists: false }` without an error. For other failures returns `{ exists: false }` and includes an `error` message describing the failure.
 *
 * @param bucketName - The name of the S3 bucket containing the object.
 * @param key - The object key (path) within the bucket.
 * @returns An object with `exists: true` if the object is present, or `exists: false` if it is missing or an error occurred; `error` is provided only for non-not-found failures.
 */
export async function checkS3ObjectExists({
  bucketName,
  key,
}: {
  bucketName: string;
  key: string;
}): Promise<{ exists: boolean; error?: string }> {
  try {
    const client = getS3Client();
    const command = new HeadObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    await client.send(command);
    return { exists: true };
  } catch (error) {
    const metadata =
      typeof error === "object" && error
        ? (error as {
            $metadata?: { httpStatusCode?: number };
            name?: string;
            Code?: string;
          })
        : undefined;
    if (
      metadata?.$metadata?.httpStatusCode === 404 ||
      metadata?.name === "NotFound" ||
      metadata?.name === "NoSuchKey" ||
      metadata?.Code === "NotFound"
    ) {
      return { exists: false };
    }

    // For other errors, return the error
    console.error("S3 object check error:", error);
    return {
      exists: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Download an object from S3.
 *
 * @param bucketName - Name of the S3 bucket containing the object.
 * @param key - Object key (path) in the bucket.
 * @returns An object with `success: true` and `body` (Buffer) when download succeeds, or `success: false` and `error` with a human-readable message on failure.
 */
export async function getS3Object({
  bucketName,
  key,
}: {
  bucketName: string;
  key: string;
}): Promise<{
  success: boolean;
  body?: Buffer;
  contentType?: string;
  cacheControl?: string;
  etag?: string;
  lastModified?: Date;
  error?: string;
}> {
  try {
    const client = getS3Client();
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    const response = await client.send(command);

    if (!response.Body) {
      return { success: false, error: "No body in S3 response" };
    }

    // Convert the stream to a Buffer
    const chunks: Uint8Array[] = [];
    const stream = response.Body as any;

    for await (const chunk of stream) {
      chunks.push(chunk);
    }

    const body = Buffer.concat(chunks);

    const etag = response.ETag ? response.ETag.replace(/"/g, "") : undefined;

    return {
      success: true,
      body,
      contentType: response.ContentType ?? undefined,
      cacheControl: response.CacheControl ?? undefined,
      etag,
      lastModified: response.LastModified,
    };
  } catch (error) {
    console.error("S3 object download error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Delete an object from S3.
 *
 * @param bucketName - Name of the S3 bucket containing the object.
 * @param key - Object key (path) in the bucket.
 * @returns An object with `success: true` when deletion succeeds; otherwise `success: false` and an error message.
 */
export async function deleteFromS3({
  bucketName,
  key,
}: {
  bucketName: string;
  key: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const client = getS3Client();
    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    await client.send(command);
    return { success: true };
  } catch (error) {
    console.error("S3 object delete error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
