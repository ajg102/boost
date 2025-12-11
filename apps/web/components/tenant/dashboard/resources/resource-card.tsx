"use client";

import type { TenantResource } from "@boost/types";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "components/ui/dropdown-menu";
import { ExternalLink, FileText, MoreVertical, Star, Trash2 } from "lucide-react";
import Link from "next/link";

interface ResourceCardProps {
  resource: TenantResource;
  tenantSlug: string;
  onEdit: (resource: TenantResource) => void;
  onDelete: (resourceId: string) => void;
}

/**
 * Card component for displaying a single resource.
 */
export function ResourceCard({ resource, tenantSlug, onEdit, onDelete }: ResourceCardProps) {
  const formatType = (type: string): string => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  const getResourceUrl = () => {
    if (resource.external_url) {
      return resource.external_url;
    }
    if (resource.s3_url) {
      return resource.s3_url;
    }
    return null;
  };

  const resourceUrl = getResourceUrl();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="flex items-center gap-2">
              {resource.title}
              {resource.is_featured && <Star className="h-4 w-4 text-amber-500 fill-amber-500" />}
            </CardTitle>
            <CardDescription className="mt-1">{resource.description}</CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(resource)}>Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDelete(resource.id)} className="text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline">{formatType(resource.type)}</Badge>
            {resource.is_public && <Badge variant="secondary">Public</Badge>}
            {resource.tags && resource.tags.length > 0 && (
              <>
                {resource.tags.map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </>
            )}
          </div>

          {resourceUrl && (
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={resourceUrl} target="_blank" rel="noopener noreferrer">
                  {resource.external_url ? (
                    <>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Link
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4 mr-2" />
                      View File
                    </>
                  )}
                </Link>
              </Button>
            </div>
          )}

          {resource.file_name && (
            <p className="text-sm text-muted-foreground">
              File: {resource.file_name}
              {resource.file_size_bytes &&
                ` (${(parseInt(resource.file_size_bytes) / 1024).toFixed(1)} KB)`}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
