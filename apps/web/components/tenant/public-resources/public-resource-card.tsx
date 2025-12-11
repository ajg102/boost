"use client";

import type { TenantResource } from "@boost/types";
import { TrackedElement } from "components/tracking/tracked-element";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent } from "components/ui/card";
import {
  BookOpen,
  Download,
  ExternalLink,
  File,
  FileText,
  GraduationCap,
  HelpCircle,
  PlayCircle,
  Share2,
  Star,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { toast } from "sonner";

interface PublicResourceCardProps {
  resource: TenantResource;
  tenantSlug: string;
  searchQuery?: string;
  selectedType?: string | null;
  selectedTag?: string | null;
}

/**
 * Card component for displaying a single public resource.
 * Simplified version without edit/delete functionality.
 */
export function PublicResourceCard({
  resource,
  tenantSlug,
  searchQuery,
  selectedType,
  selectedTag,
}: PublicResourceCardProps) {
  const handleShare = useCallback(async () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("search", searchQuery);
    if (selectedType) params.set("type", selectedType);
    if (selectedTag) params.set("tag", selectedTag);
    // Add resource ID to highlight it
    params.set("resource", resource.id);

    const shareUrl = `${window.location.origin}/resources${
      params.toString() ? `?${params.toString()}` : ""
    }`;

    // DEV Note, when on lvh.me proxy navigator.share and navigator.clipboard are not available

    // Try native share API first, fallback to clipboard
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: resource.title,
          text: resource.description || undefined,
          url: shareUrl,
        });
        return;
      } catch (error) {
        // User cancelled or share failed, fall through to clipboard
      }
    }

    // Fallback to clipboard
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Link copied to clipboard");
      } catch (error) {
        toast.error("Failed to copy link");
      }
    } else {
      toast.error("Share not available");
    }
  }, [resource, tenantSlug, searchQuery, selectedType, selectedTag]);
  const formatType = (type: string): string => {
    return type.toUpperCase();
  };

  const getResourceIcon = () => {
    switch (resource.type) {
      case "template":
        return <FileText className="h-5 w-5 text-white" />;
      case "course":
        return <GraduationCap className="h-5 w-5 text-white" />;
      case "video":
        return <PlayCircle className="h-5 w-5 text-white" />;
      case "article":
        return <BookOpen className="h-5 w-5 text-white" />;
      case "tool":
        return <Wrench className="h-5 w-5 text-white" />;
      case "document":
        return <File className="h-5 w-5 text-white" />;
      default:
        return <HelpCircle className="h-5 w-5 text-white" />;
    }
  };

  // For S3 resources, use the download endpoint
  // For external URLs, link directly
  const isS3Resource = !!resource.s3_key;
  const isExternalResource = !!resource.external_url;

  return (
    <Card className="h-full flex flex-col gap-0" id={`resource-${resource.id}`}>
      <CardContent className="flex flex-col flex-1">
        <div className="flex items-start gap-3 mb-4">
          {/* Resource Type Icon */}
          <div className="shrink-0 w-10 h-10 rounded-md bg-blue-500 flex items-center justify-center">
            {getResourceIcon()}
          </div>

          {/* Featured Star */}
          {resource.is_featured && (
            <Star className="h-5 w-5 text-amber-500 fill-amber-500 shrink-0 mt-1" />
          )}

          {/* Type Label */}
          <div className="ml-auto">
            <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
              {formatType(resource.type)}
            </Badge>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-lg font-semibold mb-2 line-clamp-2">{resource.title}</h3>

        {/* Description */}
        {resource.description && (
          <p className="text-sm text-muted-foreground mb-4 line-clamp-3 flex-1">
            {resource.description}
          </p>
        )}

        {/* Tags */}
        {resource.tags && resource.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {resource.tags.map((tag, index) => (
              <Badge
                key={index}
                variant="secondary"
                className="text-xs font-normal bg-muted text-muted-foreground"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Resource Actions */}
        <div className="mt-auto flex items-center justify-between gap-2">
          <div>
            {(isS3Resource || isExternalResource) && (
              <>
                {isS3Resource ? (
                  <TrackedElement
                    as={Link}
                    href={`/api/tenant/${tenantSlug}/resources/${resource.id}/download`}
                    eventName="resource_download_click"
                    properties={{
                      resource_id: resource.id,
                      resource_type: resource.type,
                      resource_title: resource.title,
                    }}
                    elementType="link"
                    elementText="Download Resource"
                    className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    Download Resource
                    <Download className="h-4 w-4" />
                  </TrackedElement>
                ) : (
                  <TrackedElement
                    as={Link}
                    href={resource.external_url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    eventName="resource_external_link_click"
                    properties={{
                      resource_id: resource.id,
                      resource_type: resource.type,
                      resource_title: resource.title,
                      external_url: resource.external_url,
                    }}
                    elementType="link"
                    elementText="View Resource"
                    className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    View Resource
                    <ExternalLink className="h-4 w-4" />
                  </TrackedElement>
                )}
              </>
            )}
          </div>

          {/* Share Button */}
          <TrackedElement
            as={Button}
            variant="ghost"
            size="sm"
            onClick={handleShare}
            eventName="resource_share_click"
            properties={{
              resource_id: resource.id,
              resource_type: resource.type,
              resource_title: resource.title,
            }}
            elementType="button"
            elementText="Share"
            className="shrink-0"
          >
            <Share2 className="h-4 w-4" />
          </TrackedElement>
        </div>
      </CardContent>
    </Card>
  );
}
