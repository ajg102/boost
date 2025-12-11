// Image MIME types
const IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "image/heic",
  "image/heif",
] as const;

// Common image MIME types (subset used in comments and resources)
const COMMON_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;

// Document and text MIME types
const DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/xml",
  "text/xml",
  "application/rtf",
] as const;

// Microsoft Office MIME types
const MS_OFFICE_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
] as const;

// OpenDocument MIME types
const OPENDOCUMENT_MIME_TYPES = [
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
] as const;

// Video MIME types
const VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/ogg",
  "video/mpeg",
] as const;

// Audio MIME types
const AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/wav",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
] as const;

// All accepted MIME types
const ACCEPTED_MIME_TYPES = [
  ...IMAGE_MIME_TYPES,
  ...DOCUMENT_MIME_TYPES,
  ...MS_OFFICE_MIME_TYPES,
  ...OPENDOCUMENT_MIME_TYPES,
  ...VIDEO_MIME_TYPES,
  ...AUDIO_MIME_TYPES,
] as const;

export const COMMENT_ATTACHMENT_MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const COMMENT_ATTACHMENT_ACCEPTED_MIME_TYPES = [
  ...COMMON_IMAGE_MIME_TYPES,
  ...DOCUMENT_MIME_TYPES,
  ...MS_OFFICE_MIME_TYPES,
  ...OPENDOCUMENT_MIME_TYPES,
] as const;

export const RESOURCE_MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const RESOURCE_ACCEPTED_MIME_TYPES = [...ACCEPTED_MIME_TYPES] as const;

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
  const encoder = new TextEncoder();
  if (encoder.encode(sanitized).length > 200) {
    const ext = sanitized.includes(".") ? sanitized.substring(sanitized.lastIndexOf(".")) : "";
    const nameWithoutExt = sanitized.substring(0, sanitized.lastIndexOf(".") || sanitized.length);
    // Trim to fit within byte limit
    const maxNameBytes = 200 - encoder.encode(ext).length;
    let truncated = nameWithoutExt;
    while (encoder.encode(truncated).length > maxNameBytes && truncated.length > 0) {
      truncated = truncated.slice(0, -1);
    }
    sanitized = truncated + ext;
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

export const getContentDisposition = (file: File) => {
  const isInlineType = file.type.startsWith("image/") || file.type === "application/pdf";
  const dispositionType = isInlineType ? "inline" : "attachment";
  const contentDisposition = `${dispositionType}; ${sanitizeFilenameForHeader(file.name)}`;
  return contentDisposition;
};

/**
 * Formats S3 tags as a URL-encoded query string for the x-amz-tagging header.
 * Tags must be UTF-8 encoded then URL-encoded as query parameters.
 *
 * @param tags - Record of tag key-value pairs
 * @returns URL-encoded query string in format "key1=value1&key2=value2"
 */
export const getS3Tags = (tags: Record<string, string>) => {
  // Ensure no duplicate keys
  const uniqueTags = new Map<string, string>();
  Object.entries(tags).forEach(([key, value]) => {
    if (key && value) {
      uniqueTags.set(key, value);
    }
  });

  // Format as URL-encoded query string
  // Each key and value must be URL-encoded separately
  return Array.from(uniqueTags.entries())
    .map(([key, value]) => {
      // URL-encode both key and value
      const encodedKey = encodeURIComponent(key);
      const encodedValue = encodeURIComponent(value);
      return `${encodedKey}=${encodedValue}`;
    })
    .join("&");
};
