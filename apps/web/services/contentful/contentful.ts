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
 * Type Generation:
 * Run `pnpm generate:contentful-types` to generate TypeScript types from your Contentful content model.
 * Generated types will be available at `types/contentful.ts` and can be imported like:
 *   import type { IPageBlogPost } from "types/contentful";
 */

import { documentToHtmlString } from "@contentful/rich-text-html-renderer";
import { Asset, createClient } from "contentful";
// TODO: After running `pnpm generate:contentful-types`, uncomment and use generated types:
// import type { IPageBlogPost } from "types/contentful";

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
 * Converts Contentful Rich Text content to HTML string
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
 * Fetches all blog posts from Contentful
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

    // Sort posts by publishedDate if available, otherwise by createdAt
    const sortedItems = [...response.items].sort((a, b) => {
      const dateA = (a.fields as any).publishedDate
        ? new Date((a.fields as any).publishedDate).getTime()
        : new Date(a.sys.createdAt).getTime();
      const dateB = (b.fields as any).publishedDate
        ? new Date((b.fields as any).publishedDate).getTime()
        : new Date(b.sys.createdAt).getTime();
      return dateB - dateA; // Descending order (newest first)
    });

    // Map to our interface format
    return sortedItems.map((entry) => {
      const fields = entry.fields as any;
      const featuredImage =
        fields.featuredImage &&
        typeof fields.featuredImage === "object" &&
        "sys" in fields.featuredImage
          ? (fields.featuredImage as Asset)
          : undefined;

      // Extract tag names from metadata tags array - ensure they're strings
      const tags =
        entry.metadata?.tags
          ?.map((tag: any) => {
            if (typeof tag === "string") return tag;
            if (tag?.sys?.id) return String(tag.sys.id);
            return String(tag);
          })
          .filter((tag): tag is string => typeof tag === "string") || undefined;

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
        "Contentful content type 'blogPost' not found. Please create it in your Contentful space with the required fields."
      );
    }

    return [];
  }
}

/**
 * Fetches a single blog post by slug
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

    // Extract tag names from metadata tags array
    const tags = entry.metadata?.tags?.map((tag: any) => tag.sys?.id || tag) || undefined;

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
 * Gets the full URL for a Contentful asset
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
