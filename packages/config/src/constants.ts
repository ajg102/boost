export const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";
export const BOOST_TENANT_SLUG = "boost";
export const FREE_PLAN = "free";

/**
 * Accepted MIME types for comment attachments.
 * Includes images, documents, text files, and media files.
 */
export const COMMENT_ATTACHMENT_ACCEPTED_MIME_TYPES: readonly string[] = [
  // images
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "image/heic",
  "image/heif",
  // docs & text
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/xml",
  "text/xml",
  "application/rtf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
  // media
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/ogg",
  "audio/mpeg",
  "audio/wav",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
];

/**
 * Maximum file size for comment attachments (5MB in bytes).
 */
export const COMMENT_ATTACHMENT_MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
