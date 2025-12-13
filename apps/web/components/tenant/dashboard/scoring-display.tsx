"use client";

import { useDashboardSettings } from "components/tenant/dashboard/dashboard-settings-context";
import { Badge } from "components/ui/badge";
import { Card, CardContent } from "components/ui/card";
import { getBoostIndexStage } from "lib/boost-index-score";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const MAX_SCORE = 5;
// the == null is necessary to check for null and undefined
const isNullish = (value: unknown): value is null | undefined => value == null;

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
  signal_strength?: number;
  strengths?: string[];
  weaknesses?: string[];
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
  const { dashboardSettings } = useDashboardSettings();
  const enableDetailedScoring =
    dashboardSettings.settings.feature_flags?.enable_detailed_scoring ?? false;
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

  const getProgressBarColor = (score: number) => {
    if (score >= 85) return "bg-emerald-500";
    if (score >= 75) return "bg-green-500";
    if (score >= 55) return "bg-yellow-500";
    if (score >= 40) return "bg-cyan-500";
    if (score >= 25) return "bg-blue-500";
    return "bg-purple-500";
  };

  // Color class for individual item scores (0-5 scale)
  const getItemScoreColorClass = (score: number) => {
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

  // Use signal_strength as the Boost Index Score (0-100)
  // If signal_strength is absent, compute a fallback score from section item scores
  const signalScore = useMemo(() => {
    if (!scoringData) {
      return null;
    }
    if (isNullish(scoringData.signal_strength)) {
      // Calculate total score and max possible score
      let totalScore = 0;
      let maxPossibleScore = 0;
      Object.values(scoringData.sections).forEach((section) => {
        Object.values(section).forEach((item) => {
          totalScore += item.score;
          maxPossibleScore += MAX_SCORE; // Assuming max score is 5 per item
        });
      });
      // Guard against division by zero
      if (maxPossibleScore === 0) {
        return null;
      }
      return (totalScore / maxPossibleScore) * 100;
    }
    return scoringData.signal_strength;
  }, [scoringData]);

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

  if (typeof signalScore !== "number") {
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

  // Clamp signal score to 0-100 range
  const clampedScore = Math.max(0, Math.min(100, signalScore));
  const boostIndexStage = getBoostIndexStage(clampedScore);

  return (
    <div className="space-y-6">
      {/* Boost Index Score Display with Progress Bar */}
      <div className={`p-6 rounded-lg border-2 bg-muted/50 ${boostIndexStage.borderColor}`}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Boost Index Score</p>
            <Badge
              className={`${boostIndexStage.color} ${boostIndexStage.borderColor} border-2 px-4 py-1 font-semibold`}
            >
              {boostIndexStage.label}
            </Badge>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold">{clampedScore.toFixed(0)}</span>
              <span className="text-sm text-muted-foreground">/ 100</span>
            </div>
            <div className="w-full bg-muted rounded-full h-4 overflow-hidden">
              <div
                className={`h-full ${getProgressBarColor(
                  clampedScore
                )} transition-all duration-500 ease-out`}
                style={{ width: `${clampedScore}%` }}
                role="progressbar"
                aria-valuenow={clampedScore}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Boost Index Score"
              />
            </div>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed pt-2">
            {boostIndexStage.description}
          </p>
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

      {/* Strengths - shown in both simplified and detailed views */}
      {scoringData.strengths && scoringData.strengths.length > 0 && (
        <div className="rounded-lg border bg-green-50/50 p-4">
          <h3 className="font-semibold mb-3 text-green-900">Strengths</h3>
          <ul className="space-y-2">
            {scoringData.strengths.map((strength, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <span className="text-green-600 font-bold mt-0.5">+</span>
                <span className="text-muted-foreground leading-relaxed">{strength}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Weaknesses - shown in both simplified and detailed views */}
      {scoringData.weaknesses && scoringData.weaknesses.length > 0 && (
        <div className="rounded-lg border bg-orange-50/50 p-4">
          <h3 className="font-semibold mb-3 text-orange-900">Weaknesses</h3>
          <ul className="space-y-2">
            {scoringData.weaknesses.map((weakness, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <span className="text-orange-600 font-bold mt-0.5">−</span>
                <span className="text-muted-foreground leading-relaxed">{weakness}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Detailed Sections - only shown when enable_detailed_scoring is true */}
      {enableDetailedScoring &&
        Object.entries(scoringData.sections).map(([sectionName, items]) => (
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
                        className={`${getItemScoreColorClass(item.score)} border-0`}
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
