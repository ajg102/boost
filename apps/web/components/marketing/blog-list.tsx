"use client";

import { Badge } from "components/ui/badge";
import { Card, CardDescription, CardTitle } from "components/ui/card";
import { Input } from "components/ui/input";
import { format } from "date-fns";
import { ArrowRight, Calendar, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ContentfulBlogPost } from "services/contentful/contentful";
import { getAssetUrl } from "services/contentful/contentful";

interface BlogListProps {
  posts: ContentfulBlogPost[];
}

/**
 * Render a searchable, tag-filterable list of blog posts as interactive cards.
 *
 * @param posts - Array of Contentful blog post entries to display. Each post is expected to include fields such as `title`, `excerpt`, `tags`, `featuredImage`, `publishedDate`, and `slug`, plus `sys` metadata used for ids and creation date.
 * @returns The rendered JSX element containing search and tag controls and a list of post cards.
 */
export function BlogList({ posts }: BlogListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Extract all unique tags from posts
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    posts.forEach((post) => {
      post.fields.tags?.forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [posts]);

  // Filter posts based on search query and selected tag
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesSearch =
        searchQuery === "" ||
        post.fields.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.fields.excerpt?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTag = selectedTag === null || post.fields.tags?.includes(selectedTag);

      return matchesSearch && matchesTag;
    });
  }, [posts, searchQuery, selectedTag]);

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by title or excerpt..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10 bg-white"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Tags Filter */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedTag(null)}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                selectedTag === null
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  selectedTag === tag
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Count */}
      {filteredPosts.length !== posts.length && (
        <p className="text-sm text-muted-foreground">
          Showing {filteredPosts.length} of {posts.length} posts
        </p>
      )}

      {/* Blog Posts List */}
      {filteredPosts.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-muted-foreground">No blog posts found matching your filters.</p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedTag(null);
            }}
            className="text-sm text-primary hover:underline mt-2"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-6 flex flex-col">
          {filteredPosts.map((post) => {
            const featuredImageUrl = post.fields.featuredImage
              ? getAssetUrl(post.fields.featuredImage)
              : null;
            const publishedDate = post.fields.publishedDate
              ? new Date(post.fields.publishedDate)
              : new Date(post.sys.createdAt);

            return (
              <Link key={post.sys.id} href={`/blog/${post.fields.slug}`}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
                  <div className="flex flex-col md:flex-row gap-6 p-4">
                    {featuredImageUrl && (
                      <div className="relative w-full md:w-64 h-48 md:h-auto overflow-hidden rounded-lg flex-shrink-0">
                        <img
                          src={featuredImageUrl}
                          alt={post.fields.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <div className="flex-1 p-6">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <Calendar className="h-4 w-4" />
                        <time dateTime={publishedDate.toISOString()}>
                          {format(publishedDate, "MMMM d, yyyy")}
                        </time>
                      </div>
                      <CardTitle className="text-2xl mb-2">{post.fields.title}</CardTitle>
                      {post.fields.excerpt && (
                        <CardDescription className="text-base mb-4 line-clamp-2">
                          {post.fields.excerpt}
                        </CardDescription>
                      )}
                      {post.fields.tags && post.fields.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {post.fields.tags.map((tag) => (
                            <Badge key={tag} variant="secondary">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center text-primary group-hover:gap-2 transition-all">
                        <span className="text-sm font-medium">Read more</span>
                        <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}