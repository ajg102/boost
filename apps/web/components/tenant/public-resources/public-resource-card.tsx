"use client";

import type { TenantResource } from "@boost/types";
import { Badge } from "components/ui/badge";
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
  Star,
  Wrench,
} from "lucide-react";
import Link from "next/link";

interface PublicResourceCardProps {
  resource: TenantResource;
  tenantSlug: string;
}

/**
 * Card component for displaying a single public resource.
 * Simplified version without edit/delete functionality.
 */
export function PublicResourceCard({ resource, tenantSlug }: PublicResourceCardProps) {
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
    <Card className="h-full flex flex-col gap-0">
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

        {/* Resource Action Link */}
        {(isS3Resource || isExternalResource) && (
          <div className="mt-auto">
            {isS3Resource ? (
              <Link
                href={`/api/tenant/${tenantSlug}/resources/${resource.id}/download`}
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
              >
                Download Resource
                <Download className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                href={resource.external_url!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
              >
                View Resource
                <ExternalLink className="h-4 w-4" />
              </Link>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
