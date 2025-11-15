"use client";

import { Badge } from "components/ui/badge";
import { Card, CardContent } from "components/ui/card";
import { getBoostIndexStage } from "lib/boost-index-score";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

interface ScoringDisplayProps {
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
 * Fetches scoring data from the provided URL and renders a Boost Index score UI with overall percentage, sectioned item scores, and justifications.
 *
 * @param url - Endpoint that returns a ScoringResponse whose first content entry (type `"text"`) contains the ScoringData JSON payload parsed and displayed.
 * @returns The rendered scoring UI: a loading spinner while fetching, an error card on failure, a "No scoring yet" card for empty data, or the populated Boost Index and per-section score display.
 */
export function ScoringDisplay({ journeyId, url }: ScoringDisplayProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [scoringData, setScoringData] = useState<ScoringData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchScoringData = async () => {
      setIsLoading(true);
      setError(null);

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
      } finally {
        setIsLoading(false);
      }
    };

    fetchScoringData();
  }, [url]);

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

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive">
          <p className="font-semibold">Error loading scoring data</p>
          <p className="text-sm mt-1">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!scoringData) {
    return null;
  }

  // Calculate total score and max possible score
  let totalScore = 0;
  let maxPossibleScore = 0;

  Object.values(scoringData.sections).forEach((section) => {
    Object.values(section).forEach((item) => {
      totalScore += item.score;
      maxPossibleScore += 5; // Assuming max score is 5 per item
    });
  });

  // Guard against empty scoring payload
  if (maxPossibleScore === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <p className="text-lg font-semibold mb-2">No scoring yet</p>
            <p className="text-sm text-muted-foreground">
              Scoring data will appear here once available.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const percentage = (totalScore / maxPossibleScore) * 100;
  const boostIndexStage = getBoostIndexStage(percentage);

  return (
    <div className="space-y-6">
      {/* Boost Index Score Display */}
      <div className={`p-6 rounded-lg border-2 bg-muted/50 ${boostIndexStage.borderColor}`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-2">Boost Index Score</p>
            <div className="flex items-center gap-4 mb-3">
              <Badge
                className={`${boostIndexStage.color} ${boostIndexStage.borderColor} border-2 text-2xl px-6 py-3 font-bold`}
              >
                {boostIndexStage.label}
              </Badge>
              <div>
                <p className="text-2xl font-bold">{percentage.toFixed(1)}%</p>
                <p className="text-xs text-muted-foreground">
                  {totalScore} / {maxPossibleScore} points
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {boostIndexStage.description}
            </p>
          </div>
        </div>
      </div>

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
  );
}