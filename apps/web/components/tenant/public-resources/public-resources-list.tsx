"use client";

import type { TenantResource } from "@boost/types";
import { getPublicResources } from "app/actions/tenant/resources/getPublicResources";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Input } from "components/ui/input";
import { Filter, Search, X } from "lucide-react";
import { isErr } from "models/error/utils";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { PublicResourceCard } from "./public-resource-card";

interface PublicResourcesListProps {
  tenantSlug: string;
}

/**
 * Public resources list component with search and filter functionality.
 */
export function PublicResourcesList({ tenantSlug }: PublicResourcesListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [resources, setResources] = useState<TenantResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [selectedType, setSelectedType] = useState<string | null>(searchParams.get("type") || null);
  const [selectedTag, setSelectedTag] = useState<string | null>(searchParams.get("tag") || null);
  const [showFilters, setShowFilters] = useState(false);

  // Update URL when filters change (but not on initial mount)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const params = new URLSearchParams();
    if (searchQuery) params.set("search", searchQuery);
    if (selectedType) params.set("type", selectedType);
    if (selectedTag) params.set("tag", selectedTag);

    const newUrl = params.toString()
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;

    router.replace(newUrl, { scroll: false });
  }, [searchQuery, selectedType, selectedTag, router]);

  // Load resources
  useEffect(() => {
    const loadResources = async () => {
      setIsLoading(true);
      const result = await getPublicResources({ tenantSlug });

      if (isErr(result)) {
        console.error("Failed to load resources:", result.error);
        setResources([]);
      } else {
        setResources(result.data.resources);
      }
      setIsLoading(false);

      // Scroll to resource if specified in URL
      const resourceId = searchParams.get("resource");
      if (resourceId) {
        setTimeout(() => {
          const element = document.getElementById(`resource-${resourceId}`);
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 100);
      }
    };

    void loadResources();
  }, [tenantSlug, searchParams]);

  // Get all unique types and tags
  const allTypes = useMemo(() => {
    const types = new Set<string>();
    resources.forEach((resource) => {
      types.add(resource.type);
    });
    return Array.from(types).sort();
  }, [resources]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    resources.forEach((resource) => {
      resource.tags?.forEach((tag) => tags.add(tag));
    });
    return Array.from(tags).sort();
  }, [resources]);

  // Filter resources
  const filteredResources = useMemo(() => {
    return resources.filter((resource) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          resource.title.toLowerCase().includes(query) ||
          resource.description?.toLowerCase().includes(query) ||
          resource.tags?.some((tag) => tag.toLowerCase().includes(query));

        if (!matchesSearch) {
          return false;
        }
      }

      // Type filter
      if (selectedType && resource.type !== selectedType) {
        return false;
      }

      // Tag filter
      if (selectedTag && !resource.tags?.includes(selectedTag)) {
        return false;
      }

      return true;
    });
  }, [resources, searchQuery, selectedType, selectedTag]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedType) count++;
    if (selectedTag) count++;
    return count;
  }, [selectedType, selectedTag]);

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading resources...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search resources..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filters Button */}
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-1">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
        </div>

        {/* Filter Options */}
        {showFilters && (
          <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
            {/* Type Filter */}
            {allTypes.length > 0 && (
              <div className="space-y-2">
                <span className="text-sm font-medium">Type</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedType(null)}
                    className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                      selectedType === null
                        ? "bg-primary text-primary-foreground"
                        : "bg-background border border-input hover:bg-muted"
                    }`}
                  >
                    All
                  </button>
                  {allTypes.map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedType(type === selectedType ? null : type)}
                      className={`px-3 py-1.5 rounded-full text-sm transition-colors capitalize ${
                        selectedType === type
                          ? "bg-primary text-primary-foreground"
                          : "bg-background border border-input hover:bg-muted"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tag Filter */}
            {allTags.length > 0 && (
              <div className="space-y-2">
                <span className="text-sm font-medium">Tags</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedTag(null)}
                    className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                      selectedTag === null
                        ? "bg-primary text-primary-foreground"
                        : "bg-background border border-input hover:bg-muted"
                    }`}
                  >
                    All
                  </button>
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                      className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                        selectedTag === tag
                          ? "bg-primary text-primary-foreground"
                          : "bg-background border border-input hover:bg-muted"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Results Count */}
      <p className="text-sm text-muted-foreground">
        Showing {filteredResources.length} of {resources.length} resources
      </p>

      {/* Resources Grid */}
      {filteredResources.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <p className="text-muted-foreground">
            {resources.length === 0
              ? "No public resources available"
              : "No resources match your filters"}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredResources.map((resource) => {
            const resourceId = searchParams.get("resource");
            return (
              <div
                key={resource.id}
                id={resourceId === resource.id ? `resource-${resource.id}` : undefined}
                className={resourceId === resource.id ? "scroll-mt-24" : ""}
              >
                <PublicResourceCard
                  resource={resource}
                  tenantSlug={tenantSlug}
                  searchQuery={searchQuery}
                  selectedType={selectedType}
                  selectedTag={selectedTag}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
