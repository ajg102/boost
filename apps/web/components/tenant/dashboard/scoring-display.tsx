"use client";

import { Badge } from "components/ui/badge";
import { Card, CardContent } from "components/ui/card";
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
 * Calculate letter grade based on sum of scores
 * Standard grading: A (90-100%), B (80-89%), C (70-79%), D (60-69%), F (<60%)
 */
function calculateLetterGrade(
  totalScore: number,
  maxPossibleScore: number
): {
  grade: string;
  percentage: number;
  color: string;
} {
  const percentage = (totalScore / maxPossibleScore) * 100;

  let grade: string;
  let color: string;

  if (percentage >= 90) {
    grade = "A";
    color = "bg-green-600 text-white";
  } else if (percentage >= 80) {
    grade = "B";
    color = "bg-blue-600 text-white";
  } else if (percentage >= 70) {
    grade = "C";
    color = "bg-yellow-600 text-white";
  } else if (percentage >= 60) {
    grade = "D";
    color = "bg-orange-600 text-white";
  } else {
    grade = "F";
    color = "bg-red-600 text-white";
  }

  return { grade, percentage, color };
}

/**
 * Component that fetches and displays scoring JSON inline on the page.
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

  const gradeInfo = calculateLetterGrade(totalScore, maxPossibleScore);

  return (
    <div className="space-y-6">
      {/* Grade Display */}
      <div className="flex items-center gap-6 p-4 rounded-lg border bg-muted/50">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground mb-1">Overall Grade</p>
          <Badge className={`${gradeInfo.color} text-2xl px-6 py-3 font-bold`}>
            {gradeInfo.grade}
          </Badge>
          <p className="text-sm text-muted-foreground mt-2">
            {gradeInfo.percentage.toFixed(1)}% ({totalScore} / {maxPossibleScore} points)
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground mb-1">Total Score</p>
          <p className="text-3xl font-bold">
            {totalScore} / {maxPossibleScore}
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
