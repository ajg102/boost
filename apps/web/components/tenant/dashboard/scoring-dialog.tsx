"use client";

import { Button } from "components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "components/ui/dialog";
import { Badge } from "components/ui/badge";
import { Eye, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface ScoringDialogProps {
  journeyId: string;
  url: string;
}

interface ScoringData {
  sections: {
    [key: string]: {
      [key: string]: {
        label: string;
        score: number;
        justification: string;
      };
    };
  };
  overall_summary: string;
}

interface MessageContent {
  type: string;
  text: string;
}

interface ScoringResponse {
  id: string;
  type: string;
  role: string;
  model: string;
  content: MessageContent[];
  stop_reason: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

/**
 * Dialog component that fetches and displays scoring JSON from a presigned URL.
 */
export function ScoringDialog({ journeyId, url }: ScoringDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [scoringData, setScoringData] = useState<ScoringData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOpen = async () => {
    setIsOpen(true);
    setIsLoading(true);
    setError(null);
    setScoringData(null);

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: ScoringResponse = await response.json();

      // Extract the JSON from the text content
      if (data.content && data.content.length > 0 && data.content[0].type === "text") {
        const textContent = data.content[0].text;
        try {
          const parsedData = JSON.parse(textContent) as ScoringData;
          setScoringData(parsedData);
        } catch (parseError) {
          throw new Error("Failed to parse JSON content");
        }
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to load scoring data";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColorClass = (score: number) => {
    if (score >= 4) return "bg-green-500 text-white";
    if (score >= 3) return "bg-yellow-500 text-white";
    if (score >= 2) return "bg-orange-500 text-white";
    return "bg-red-500 text-white";
  };

  const formatSectionName = (name: string) => {
    return name
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (open) {
        handleOpen();
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Eye className="h-4 w-4 mr-2" />
          View Scoring
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Scoring Report - {journeyId.slice(0, 8)}...</DialogTitle>
          <DialogDescription>Detailed scoring analysis for this journey</DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[calc(90vh-8rem)] pr-4">
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive">
              <p className="font-semibold">Error loading scoring data</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          )}

          {scoringData && !isLoading && (
            <div className="space-y-6">
              {/* Overall Summary */}
              {scoringData.overall_summary && (
                <div className="rounded-lg border bg-muted/50 p-4">
                  <h3 className="font-semibold mb-2">Overall Summary</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {scoringData.overall_summary}
                  </p>
                </div>
              )}

              {/* Sections */}
              {Object.entries(scoringData.sections).map(([sectionName, items]) => (
                <div key={sectionName} className="rounded-lg border p-4">
                  <h3 className="font-semibold text-lg mb-4">{formatSectionName(sectionName)}</h3>
                  <div className="space-y-4">
                    {Object.entries(items).map(([itemKey, item]) => (
                      <div key={itemKey} className="border-l-4 border-l-muted pl-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{item.label}</h4>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className={`${getScoreColorClass(item.score)} border-0`}
                            >
                              Score: {item.score}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {item.justification}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

