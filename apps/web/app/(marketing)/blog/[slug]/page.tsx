import { SanitizedHtml } from "components/marketing/sanitized-html";
import { Avatar, AvatarFallback, AvatarImage } from "components/ui/avatar";
import { Button } from "components/ui/button";
import { format } from "date-fns";
import { ArrowLeft, Calendar } from "lucide-react";
import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAssetUrl, getBlogPostBySlug } from "services/contentful/contentful";

/**
 * Generate page metadata for a blog post identified by its slug.
 *
 * @param params - Promise resolving to an object containing the route `slug`
 * @returns Metadata object with `title` and optional `description`. If a post is found the title is `<post title> | Boost Blog` and the description is the post excerpt when available; otherwise the title is `Post Not Found | Boost Blog`.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: "Post Not Found | Boost Blog",
    };
  }

  return {
    title: `${post.fields.title} | Boost Blog`,
    description: post.fields.excerpt || "Read more on the Boost blog",
  };
}

/**
 * Render the blog post detail page for a given slug.
 *
 * Fetches the blog post by `slug` and renders its title, publish date, author (if present),
 * optional featured image, excerpt, and HTML content.
 * Triggers a 404 response via `notFound()` when no post is found.
 *
 * @param params - An object (wrapped in a Promise) containing the route `slug` parameter.
 * @returns The blog post page as a React element.
 */
export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const post = await getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const featuredImageUrl = post.fields.featuredImage
    ? getAssetUrl(post.fields.featuredImage)
    : null;
  const publishedDate = post.fields.publishedDate
    ? new Date(post.fields.publishedDate)
    : new Date(post.sys.createdAt);

  return (
    <div className="min-h-screen pt-20 pb-16 container mx-auto">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <Button variant="ghost" asChild className="mb-8">
          <Link href="/blog">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Blog
          </Link>
        </Button>

        <article>
          <header className="mb-8">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">{post.fields.title}</h1>
            <div className="flex flex-col gap-2 text-muted-foreground mb-6">
              {post.fields.author?.fields?.name && (
                <div className="flex items-center gap-2">
                  <Avatar>
                    <AvatarImage
                      src={post.fields.author.fields.avatar?.fields.file?.url as string}
                    />
                    <AvatarFallback>{post.fields.author.fields.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <p className="ml-2">{post.fields.author.fields.name}</p>
                </div>
              )}
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <time dateTime={publishedDate.toISOString()}>
                  {format(publishedDate, "MMMM d, yyyy")}
                </time>
              </p>
            </div>
            {featuredImageUrl && (
              <div className="relative w-full h-96 overflow-hidden rounded-lg mb-8">
                <img
                  src={featuredImageUrl}
                  alt={post.fields.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            {post.fields.excerpt && (
              <p className="text-xl text-muted-foreground leading-relaxed">{post.fields.excerpt}</p>
            )}
          </header>

          <SanitizedHtml
            html={post.fields.content || ""}
            className="prose blog-content max-w-none"
          />

          <footer className="mt-12 pt-8 border-t">
            <Button variant="outline" asChild>
              <Link href="/blog">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Blog
              </Link>
            </Button>
          </footer>
        </article>
      </div>
    </div>
  );
}
