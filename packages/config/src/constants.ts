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

/**
 * Default form submission statuses for new tenants.
 * These are the default statuses used in the kanban board view.
 */
export const DEFAULT_FORM_SUBMISSION_STATUSES = [
  {
    status: "pending",
    label: "Pending",
    description: "The form submission is pending.",
    sort_order: 100,
    is_active: true,
    is_terminal: false,
    base_color: "gray",
  },
  {
    status: "in_review",
    label: "In Review",
    description: "The form submission is in review.",
    sort_order: 200,
    is_active: true,
    is_terminal: false,
    base_color: "yellow",
  },
  {
    status: "approved",
    label: "Approved",
    description: "The form submission is approved.",
    sort_order: 300,
    is_active: true,
    is_terminal: true,
    base_color: "green",
  },
  {
    status: "rejected",
    label: "Rejected",
    description: "The form submission is rejected.",
    sort_order: 400,
    is_active: true,
    is_terminal: true,
    base_color: "red",
  },
] as const;

/**
 * Default tenant settings for new tenants.
 * These are the default feature flags and settings used when a tenant is created.
 */
export const DEFAULT_TENANT_SETTINGS = [
  {
    key: "submission.default_status",
    value: { value: "pending" },
  },
] as const;
