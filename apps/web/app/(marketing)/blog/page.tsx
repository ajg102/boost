import { BlogList } from "components/marketing/blog-list";
import type { Metadata } from "next";
import { getBlogPosts } from "services/contentful/contentful";

export const metadata: Metadata = {
  title: "Blog | Boost",
  description: "Insights, updates, and stories from the Boost team",
  robots: process.env.NEXT_PUBLIC_APP_ENV === "prod" ? "index, follow" : "noindex, nofollow",
};

/**
 * Displays the Blog page, fetching and showing posts from Contentful.
 *
 * @returns The page element containing a header and either an empty-state message or a BlogList populated with the fetched posts.
 */
export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <div className="min-h-screen pt-20 pb-16 container mx-auto">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-4">Blog</h1>
          <p className="text-muted-foreground text-lg">
            Insights, updates, and stories from the Boost team
          </p>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">No blog posts available at this time.</p>
            <p className="text-sm text-muted-foreground mt-2">Check back soon for updates!</p>
          </div>
        ) : (
          <BlogList posts={posts} />
        )}
      </div>
    </div>
  );
}
