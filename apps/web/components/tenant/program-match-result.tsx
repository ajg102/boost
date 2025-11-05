"use client";

import { Badge } from "components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "components/ui/collapsible";

import { ProgramVersion } from "@boost/types";
import { formatDate, renderString } from "lib/formatters";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  DollarSign,
  ExternalLink,
  MapPin,
  Tag,
} from "lucide-react";
import { useState } from "react";
import { TrackedElement, TrackingProvider } from "../tracking";

/**
 * Render a collapsible card that displays detailed attributes and action links for a program.
 *
 * Shows cost, duration, location, deadlines, eligibility, and tags when present, and includes
 * optional external links for "Program Details" and "Apply Now".
 *
 * @param program - The program version data whose fields populate the card
 * @returns A JSX element containing a collapsible card populated with the program's fields and optional action links
 */
function ProgramMatchResult({ program }: { program: ProgramVersion }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <TrackingProvider config={{ programId: program.program_id, tenantId: program.tenant_id }}>
      <Card className="border-l-4 border-l-primary bg-primary/5 p-0 overflow-hidden">
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-primary/10 transition-colors p-6">
              <CardTitle className="text-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tag className="h-5 w-5 text-primary" />
                  Program Details
                </div>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-primary" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-primary" />
                )}
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-4 pt-0 pb-6">
              {/* Cost */}
              {program.cost && (
                <div className="flex items-center gap-3">
                  <DollarSign className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">Cost:</span>
                    <p className="text-sm text-muted-foreground">{renderString(program.cost)}</p>
                  </div>
                </div>
              )}

              {/* Duration */}
              {program.duration && (
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">Duration:</span>
                    <p className="text-sm text-muted-foreground">
                      {renderString(program.duration)}
                    </p>
                  </div>
                </div>
              )}

              {/* Location */}
              {program.location && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">Location:</span>
                    <p className="text-sm text-muted-foreground">
                      {renderString(program.location)}
                    </p>
                  </div>
                </div>
              )}

              {/* Deadlines */}
              {program.deadlines && (
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-purple-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">Deadlines:</span>
                    <p className="text-sm text-muted-foreground">{formatDate(program.deadlines)}</p>
                  </div>
                </div>
              )}

              {/* Eligibility */}
              {program.eligibility && (
                <div className="flex items-center gap-3">
                  <Tag className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">Eligibility:</span>
                    <p className="text-sm text-muted-foreground">
                      {renderString(program.eligibility)}
                    </p>
                  </div>
                </div>
              )}

              {/* Tags */}
              {program.tags && Array.isArray(program.tags) && program.tags.length > 0 && (
                <div className="flex items-center gap-3">
                  <Tag className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">Tags:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {program.tags.map((tag, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {String(tag)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Action Links */}
              {(program.program_url || program.application_url) && (
                <div className="pt-2 border-t border-border p-6">
                  <div className="flex flex-wrap gap-2">
                    {program.program_url && (
                      <TrackedElement
                        as="a"
                        href={program.program_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-primary hover:text-primary/80 underline"
                        eventName="program_link_click"
                        properties={{
                          link_text: "Program Details",
                          program_name: program.name,
                          url: program.program_url,
                        }}
                        url={program.program_url}
                      >
                        <ExternalLink className="h-3 w-3" />
                        Program Details
                      </TrackedElement>
                    )}
                    {program.application_url && (
                      <TrackedElement
                        as="a"
                        href={program.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-green-600 hover:text-green-700 underline"
                        eventName="application_link_click"
                        properties={{
                          link_text: "Apply Now",
                          program_name: program.name,
                          url: program.application_url,
                        }}
                        url={program.application_url}
                      >
                        <ExternalLink className="h-3 w-3" />
                        Apply Now
                      </TrackedElement>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </TrackingProvider>
  );
}

export default ProgramMatchResult;
