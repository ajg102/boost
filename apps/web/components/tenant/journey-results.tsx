"use client";

import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import Markdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";

import {
  JourneyMilestone,
  JourneyRecommendation,
  JourneySession,
  JourneyTodo,
  ProgramVersion,
  Tenant,
} from "@boost/types";
import { downloadFile } from "lib/downloadFile";
import {
  Calendar,
  CheckCircle,
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
  Target,
  TrendingUp,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { TrackedElement } from "../tracking";
import ProgramMatchResult from "./program-match-result";

const getIcon = (rank: number) => {
  switch (rank) {
    case 1:
      return <Target className="h-5 w-5 text-primary" />;
    case 2:
      return <TrendingUp className="h-5 w-5 text-secondary" />;
    case 3:
      return <Lightbulb className="h-5 w-5 text-accent" />;
    default:
      return <CheckCircle className="h-5 w-5 text-muted-foreground" />;
  }
};

const getPriorityColor = (rank: number) => {
  switch (rank) {
    case 1:
      return "bg-primary text-primary-foreground";
    case 2:
      return "bg-secondary text-secondary-foreground";
    case 3:
      return "bg-accent text-accent-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
};

interface ResultsDisplayProps {
  recommendations: (JourneyRecommendation & { program: ProgramVersion | undefined })[];
  todos: JourneyTodo[];
  tenant: Tenant;
  milestones: JourneyMilestone[];
  journeySession: JourneySession & { completion_message_markdown: string | null };
}

/**
 * Display the completed assessment results, including prioritized recommendations, action items, milestones, and a PDF download control.
 *
 * @param recommendations - Recommendations with priority (`rank`), title, summary, `reasons_json`, and optional related `program` data.
 * @param todos - Action items to show under "Your Action Items", including `rank`, title, description, and optional `due_at`.
 * @param milestones - Milestones to show under "Upcoming Milestones", including title, summary, and optional `target_at`.
 * @param tenant - The tenant data.
 * @param journeySession - The journey session data.
 * @returns A React element rendering the complete results view for the assessment.
 */
export function ResultsDisplay({
  recommendations,
  todos,
  tenant,
  milestones,
  journeySession,
}: ResultsDisplayProps) {
  const pdfRef = useRef<HTMLDivElement>(null);
  const { journeyId } = useParams<{ tenantSlug: string; journeyId: string }>();

  const { data: session } = useSession();

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const handleDownloadPDF = async () => {
    if (!journeyId || isGeneratingPDF) return;
    if (journeySession.user_id !== session?.user.id) {
      return toast.error("You are not authorized to download this PDF");
    }

    setIsGeneratingPDF(true);
    try {
      const response = await fetch(`/api/journeys/${journeyId}/pdf`, {
        headers: { Accept: "application/pdf" },
        credentials: "same-origin",
      });

      if (response.status === 302) {
        const data = await response.json();
        window.location.href = data.url;
        return;
      }

      if (!response.ok) {
        return toast.error(response.statusText || "Failed to generate PDF");
      }

      // For PDF responses, result.data is the Response object
      await downloadFile(response, `business-journey-${journeyId.slice(0, 8)}.pdf`);
    } catch (error) {
      console.error("Error downloading PDF:", error);
      // You could add a toast notification here
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // in a client component

  return (
    <div ref={pdfRef} className="min-h-screen bg-linear-to-br from-background to-muted p-4 pb-20">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
              <CheckCircle className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-3xl font-bold text-balance">
              Your Personalized Journey
            </CardTitle>
            <CardDescription className="text-lg text-pretty">
              {journeySession.completion_message_markdown ? (
                <Markdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw]}
                  components={{
                    a: ({ children, href }) => (
                      <a
                        href={href}
                        className="text-primary underline"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {children}
                      </a>
                    ),
                  }}
                >
                  {journeySession.completion_message_markdown}
                </Markdown>
              ) : (
                `Based on your responses, we've created a customized roadmap to help you achieve your
              goals.`
              )}
            </CardDescription>
          </CardHeader>

          {journeySession.user_id === session?.user.id && (
            <CardContent>
              <div className="flex flex-col gap-4 justify-center items-center">
                <div className="w-full flex items-center justify-center">
                  <div className="flex items-center gap-2 bg-green-100 text-green-800 rounded px-4 py-2 mb-2 border border-green-300">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span>
                      We've notified <span className="font-semibold">{tenant.display_name}</span> of
                      your founder submission.
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Recommendations */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-center">Your Action Plan</h2>
            <TrackedElement
              eventName="download_pdf"
              properties={{ button_text: "Download PDF" }}
              enabled={!isGeneratingPDF}
            >
              <Button
                onClick={handleDownloadPDF}
                size="lg"
                disabled={isGeneratingPDF}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                {isGeneratingPDF ? "Generating PDF..." : "Download PDF"}
              </Button>
            </TrackedElement>
          </div>

          {recommendations.map((recommendation) => (
            <Card key={recommendation.id} className="relative overflow-hidden">
              <CardHeader>
                <div className="flex items-start gap-4">
                  <div className="shrink-0">{getIcon(recommendation.rank)}</div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className={getPriorityColor(recommendation.rank)}>
                        Priority {recommendation.rank}
                      </Badge>
                    </div>
                    <CardTitle className="text-xl text-balance">{recommendation.title}</CardTitle>
                    <CardDescription className="text-base text-pretty">
                      {recommendation.summary}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
                    Why this matters for you:
                  </h4>
                  <ul className="space-y-2">
                    {(recommendation.reasons_json as string[]).map(
                      (reason: string, index: number) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                          <span className="text-pretty">{reason}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
                {recommendation.program_id && recommendation.program && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
                      Related Program:
                    </h4>
                    <p className="text-pretty font-bold text-lg">{recommendation.program.name}</p>
                    <p className="text-pretty">{recommendation.program.summary}</p>
                    <ProgramMatchResult program={recommendation.program} />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action Items & Checkpoints */}
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Action Items */}
          {todos.length > 0 && (
            <div>
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-blue-600" />
                    Your Action Items
                  </CardTitle>
                  <CardDescription>
                    Prioritized tasks to drive you towards your goals
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {todos.map((todo) => (
                    <div
                      key={todo.id}
                      className="p-4 rounded-lg border-2 transition-all cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                          {todo.rank}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-1">{todo.title}</h3>
                          <p className="text-sm text-gray-600 mb-2">{todo.description}</p>
                          <div className="flex items-center gap-2">
                            {todo.due_at && (
                              <Badge variant="outline" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                Due{" "}
                                {todo.due_at ? new Date(todo.due_at).toLocaleDateString() : "N/A"}
                              </Badge>
                            )}
                            {/* {(todo.status as string) && (
                              <Badge variant="secondary" className="text-xs">
                                {todo.status as string}
                              </Badge>
                            )} */}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Milestones */}
          {milestones.length > 0 && (
            <div>
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    Upcoming Milestones
                  </CardTitle>
                  <CardDescription>Key achievements on your growth journey</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {milestones.map((milestone) => (
                    <div
                      key={milestone.id}
                      className="p-4 rounded-lg border border-gray-200 bg-linear-to-br from-green-50 to-emerald-50"
                    >
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-1">{milestone.title}</h3>
                          <p className="text-sm text-gray-600 mb-2">{milestone.summary}</p>
                          <div className="flex items-center gap-2">
                            {milestone.target_at && (
                              <Badge variant="outline" className="text-xs bg-white">
                                <Calendar className="h-3 w-3 mr-1" />
                                Target:{" "}
                                {milestone.target_at
                                  ? new Date(milestone.target_at).toLocaleDateString()
                                  : "N/A"}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
