/**
 * Contentful service for fetching blog posts
 *
 * Expected Contentful Content Model:
 * - Content Type: "pageBlogPost"
 *   - Fields:
 *     - title (Short text)
 *     - slug (Short text, unique)
 *     - excerpt (Short text, optional)
 *     - content (Long text or Rich text, optional)
 *     - publishedDate (Date & time, optional)
 *     - featuredImage (Media, Asset, optional)
 *     - tags (Tags, optional)
 *     - author (Reference, optional - should have a "name" field)
 *
 * Environment Variables Required:
 * - CONTENTFUL_SPACE_ID: Your Contentful space ID
 * - CONTENTFUL_ACCESS_TOKEN: Your Contentful Content Delivery API access token
 * - CONTENTFUL_ENVIRONMENT: (Optional) Contentful environment, defaults to "master"
 *
 */

import { documentToHtmlString } from "@contentful/rich-text-html-renderer";
import { Asset, createClient } from "contentful";

const CONTENTFUL_SPACE_ID = process.env.CONTENTFUL_SPACE_ID;
const CONTENTFUL_ACCESS_TOKEN = process.env.CONTENTFUL_ACCESS_TOKEN;
const CONTENTFUL_ENVIRONMENT = process.env.CONTENTFUL_ENVIRONMENT || "master";

// Create Contentful client
const getClient = () => {
  if (!CONTENTFUL_SPACE_ID || !CONTENTFUL_ACCESS_TOKEN) {
    throw new Error("Contentful credentials not configured");
  }

  return createClient({
    space: CONTENTFUL_SPACE_ID,
    accessToken: CONTENTFUL_ACCESS_TOKEN,
    environment: CONTENTFUL_ENVIRONMENT,
  });
};

export interface ContentfulBlogPost {
  sys: {
    id: string;
    createdAt: string;
    updatedAt: string;
  };
  fields: {
    title: string;
    slug: string;
    excerpt?: string;
    content?: string;
    publishedDate?: string;
    featuredImage?: Asset;
    tags?: string[];
    author?: {
      fields?: {
        name?: string;
      };
    };
  };
}

/**
 * Convert Contentful Rich Text (or an already-rendered HTML string) into an HTML string.
 *
 * @param content - A Contentful Rich Text document object, an HTML string, or any falsy value
 * @returns The resulting HTML string; returns an empty string if `content` is falsy, not a Rich Text document, or conversion fails
 */
function contentToHtml(content: any): string {
  if (!content) return "";

  // If it's already a string, return it
  if (typeof content === "string") {
    return content;
  }

  // If it's a Rich Text document object, convert it to HTML
  if (content && typeof content === "object" && content.nodeType === "document") {
    try {
      return documentToHtmlString(content);
    } catch (error) {
      console.error("Error converting Rich Text to HTML:", error);
      return "";
    }
  }

  // If it's an object but not Rich Text, return empty string
  return "";
}

/**
 * Extracts and normalizes tags from a Contentful entry's metadata.
 * Handles various tag formats: string tags, tag objects with sys.id, and fallback to String conversion.
 *
 * @param entry - Contentful entry with metadata.tags array
 * @returns Array of normalized tag strings, or undefined if no tags exist
 */
function extractTagsFromEntry(entry: { metadata?: { tags?: any[] } }): string[] | undefined {
  return (
    entry.metadata?.tags
      ?.map((tag: any) => {
        if (typeof tag === "string") return tag;
        if (tag?.sys?.id) return String(tag.sys.id);
        return String(tag);
      })
      .filter((tag): tag is string => typeof tag === "string") || undefined
  );
}

/**
 * Fetches blog posts of content type "pageBlogPost" from Contentful, ordered by published date then creation date.
 *
 * @returns An array of `ContentfulBlogPost` objects mapped from Contentful entries; returns an empty array if Contentful credentials are missing, if the content type is not found, or if an error occurs while fetching.
 */
export async function getBlogPosts(): Promise<ContentfulBlogPost[]> {
  if (!CONTENTFUL_SPACE_ID || !CONTENTFUL_ACCESS_TOKEN) {
    console.warn("Contentful credentials not configured");
    return [];
  }

  try {
    const client = getClient();

    // Fetch entries using the SDK - it handles linked assets automatically
    const response = await client.getEntries({
      content_type: "pageBlogPost",
      limit: 100,
      include: 2, // Include linked assets
      order: ["-fields.publishedDate", "-sys.createdAt"], // Try publishedDate first, fallback to createdAt
    });

    // Map to our interface format - use response.items directly since ordering is handled by the API
    const sortedItems = response.items;
    return sortedItems.map((entry) => {
      const fields = entry.fields as any;
      const featuredImage =
        fields.featuredImage &&
        typeof fields.featuredImage === "object" &&
        "sys" in fields.featuredImage
          ? (fields.featuredImage as Asset)
          : undefined;

      const tags = extractTagsFromEntry(entry);

      return {
        sys: {
          id: entry.sys.id,
          createdAt: entry.sys.createdAt,
          updatedAt: entry.sys.updatedAt,
        },
        fields: {
          title: fields.title as string,
          slug: fields.slug as string,
          excerpt: fields.excerpt || undefined,
          content: contentToHtml(fields.content),
          publishedDate: fields.publishedDate || undefined,
          featuredImage,
          tags,
          author: fields.author || undefined,
        },
      };
    });
  } catch (error: any) {
    console.error("Error fetching blog posts from Contentful:", error);

    // Provide helpful error messages
    if (error.message?.includes("not found") || error.sys?.id === "NotFound") {
      console.warn(
        "Contentful content type 'pageBlogPost' not found. Please create it in your Contentful space with the required fields."
      );
    }

    return [];
  }
}

/**
 * Retrieve a blog post identified by its slug from Contentful.
 *
 * @param slug - The slug of the blog post to fetch
 * @returns The corresponding `ContentfulBlogPost` if found, or `null` if no match exists or an error occurs
 */
export async function getBlogPostBySlug(slug: string): Promise<ContentfulBlogPost | null> {
  if (!CONTENTFUL_SPACE_ID || !CONTENTFUL_ACCESS_TOKEN) {
    console.warn("Contentful credentials not configured");
    return null;
  }

  try {
    const client = getClient();

    // Fetch entry by slug using the SDK
    const response = await client.getEntries({
      content_type: "pageBlogPost",
      "fields.slug": slug,
      limit: 1,
      include: 2, // Include linked assets
    });

    const entry = response.items[0];
    if (!entry) {
      return null;
    }

    // Map to our interface format
    const fields = entry.fields as any;
    const featuredImage =
      fields.featuredImage &&
      typeof fields.featuredImage === "object" &&
      "sys" in fields.featuredImage
        ? (fields.featuredImage as Asset)
        : undefined;

    const tags = extractTagsFromEntry(entry);

    return {
      sys: {
        id: entry.sys.id,
        createdAt: entry.sys.createdAt,
        updatedAt: entry.sys.updatedAt,
      },
      fields: {
        title: fields.title || "",
        slug: fields.slug || "",
        excerpt: fields.excerpt || undefined,
        content: contentToHtml(fields.content),
        publishedDate: fields.publishedDate || undefined,
        featuredImage,
        tags,
        author: fields.author || undefined,
      },
    };
  } catch (error: any) {
    console.error(`Error fetching blog post with slug "${slug}" from Contentful:`, error);
    return null;
  }
}

/**
 * Compute a fully qualified HTTPS URL for a Contentful asset.
 *
 * @param asset - The Contentful `Asset` object; may be undefined or missing a file URL.
 * @returns The asset's fully-qualified URL (starting with `https://`) or `null` if no usable URL is available.
 */
export function getAssetUrl(asset?: Asset): string | null {
  if (!asset?.fields?.file?.url) {
    return null;
  }

  const url = typeof asset.fields.file.url === "string" ? asset.fields.file.url : null;

  if (!url) {
    return null;
  }

  // Contentful URLs are relative, need to prepend https:
  if (url.startsWith("//")) {
    return `https:${url}`;
  }
  if (url.startsWith("http")) {
    return url;
  }
  return `https:${url}`;
}