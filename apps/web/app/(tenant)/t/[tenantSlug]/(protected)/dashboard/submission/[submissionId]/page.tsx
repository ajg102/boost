import { GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { appEnvSchema } from "@boost/config/web";
import {
  FormAnswer,
  initDao,
  JourneyMilestone,
  JourneyRecommendation,
  JourneySession,
  JourneyTodo,
  knex,
  ProgramVersion,
} from "@boost/db";
import { BackNavigationButton } from "components/tenant/dashboard/back-navigation-button";
import { CollapsibleSection } from "components/tenant/dashboard/collapsible-section";
import { ScoringDisplay } from "components/tenant/dashboard/scoring-display";
import { Badge } from "components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import { ScrollToTop } from "components/ui/scroll-to-top";
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  Target,
  TrendingUp,
} from "lucide-react";
import { notFound } from "next/navigation";
import { getS3Client } from "services/aws/s3";
import formatAnswer from "services/forms/format-answer";

interface SubmissionPageProps {
  params: Promise<{
    tenantSlug: string;
    submissionId: string;
  }>;
}

const getIcon = (rank: number) => {
  switch (rank) {
    case 1:
      return <Target className="h-5 w-5 text-primary" />;
    case 2:
      return <TrendingUp className="h-5 w-5 text-secondary" />;
    case 3:
      return <Lightbulb className="h-5 w-5 text-accent" />;
    default:
      return <CheckCircle2 className="h-5 w-5 text-muted-foreground" />;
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

/**
 * Renders the submission details page for a given tenant and submission.
 *
 * Fetches tenant, journey session, form answers, recommendations, todos, milestones,
 * and current program versions from the database; checks S3 for optional scoring data;
 * formats answers and builds quick navigation links before rendering the UI.
 *
 * If the tenant or journey session is not found, this function calls `notFound()` to
 * produce a 404 response.
 *
 * @param params - An object (awaited) that provides `tenantSlug` and `submissionId`.
 * @returns A React element representing the submission details page.
 */
export default async function SubmissionPage({ params }: SubmissionPageProps) {
  const { tenantSlug, submissionId } = await params;

  const db = knex();
  const dao = initDao(db);

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  // Get journey session with user information (admin view - no user filter)
  const journeySessionResult = await db<JourneySession>("journey_session")
    .join("user", "journey_session.user_id", "user.id")
    .where("journey_session.tenant_id", tenant.id)
    .where("journey_session.id", submissionId)
    .select("journey_session.*", "user.name as user_name", "user.email as user_email")
    .first();

  if (!journeySessionResult) {
    notFound();
  }

  const journeySession = journeySessionResult as JourneySession & {
    user_name: string | null;
    user_email: string | null;
  };

  // Get form answers
  const formAnswers = await db<FormAnswer>("form_answer")
    .where("journey_session_id", journeySession.id)
    .where("tenant_id", tenant.id)
    .select("*")
    .orderBy("created_at", "asc");

  // Format answers
  const answers: Record<string, unknown> = {};
  formAnswers.forEach((answer) => formatAnswer(answer, answers));

  // Get recommendations, todos, and milestones
  const [recommendations, todos, milestones, programVersions] = await Promise.all([
    db<JourneyRecommendation>("journey_recommendation")
      .where("journey_session_id", journeySession.id)
      .where("tenant_id", tenant.id)
      .orderBy("rank", "asc")
      .select("*"),
    db<JourneyTodo>("journey_todo")
      .where("journey_session_id", journeySession.id)
      .where("tenant_id", tenant.id)
      .orderBy("rank", "asc")
      .select("*"),
    db<JourneyMilestone>("journey_milestone")
      .where("journey_session_id", journeySession.id)
      .where("tenant_id", tenant.id)
      .orderBy("target_at", "desc")
      .select("*"),
    db<ProgramVersion>("program_version")
      .where("tenant_id", tenant.id)
      .where("is_current", true)
      .select("*"),
  ]);

  const recommendationsWithPrograms = recommendations.map((recommendation) => ({
    ...recommendation,
    program: programVersions.find((program) => program.program_id === recommendation.program_id),
  }));

  // Check for scoring data in S3
  let scoringUrl: string | null = null;
  const s3Client = getS3Client();
  const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;

  if (bucketName) {
    try {
      const Key = `journeys/${submissionId}/output-score.json`;
      await s3Client.send(new HeadObjectCommand({ Bucket: bucketName, Key }));
      scoringUrl = await getSignedUrl(s3Client, new GetObjectCommand({ Bucket: bucketName, Key }), {
        expiresIn: 900,
      });
    } catch (error) {
      // Scoring data doesn't exist, which is fine
      scoringUrl = null;
    }
  }

  // Build quick links based on available sections
  const quickLinks = [];
  if (formAnswers.length > 0) quickLinks.push({ label: "Form Answers", href: "#form-answers" });
  if (recommendations.length > 0)
    quickLinks.push({ label: "Recommendations", href: "#recommendations" });
  if (todos.length > 0) quickLinks.push({ label: "Action Items", href: "#action-items" });
  if (milestones.length > 0) quickLinks.push({ label: "Milestones", href: "#milestones" });
  if (scoringUrl) quickLinks.push({ label: "Scoring", href: "#scoring" });

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Submission Details</h1>
            <p className="text-muted-foreground">View complete details for this submission</p>
          </div>
          <BackNavigationButton />
        </div>

        {/* Submission Information - At top with quick links */}
        <Card id="submission-info">
          <CardHeader>
            <CardTitle>Submission Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* User Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">User</p>
                  <p className="font-medium">{journeySession.user_name || "Anonymous"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{journeySession.user_email || "N/A"}</p>
                </div>
              </div>

              {/* Status and Dates */}
              <div className="flex items-center gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge
                    className={
                      journeySession.status === "completed"
                        ? "bg-green-100 text-green-800 border-green-300"
                        : journeySession.status === "active"
                        ? "bg-blue-100 text-blue-800 border-blue-300"
                        : "bg-gray-100 text-gray-800 border-gray-300"
                    }
                  >
                    {journeySession.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Started</p>
                  <p className="font-medium">
                    {new Date(journeySession.started_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                {journeySession.completed_at && (
                  <div>
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="font-medium">
                      {new Date(journeySession.completed_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Links */}
              {quickLinks.length > 0 && (
                <div className="pt-4 border-t">
                  <p className="text-sm font-medium mb-3">Quick Navigation</p>
                  <div className="flex flex-wrap gap-2">
                    {quickLinks.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        className="px-4 py-2 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-sm font-medium"
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Scoring - Show at top if available */}
        {scoringUrl && (
          <CollapsibleSection
            id="scoring"
            title="Scoring Analysis"
            description="Detailed scoring analysis for this journey"
            defaultOpen={true}
          >
            <ScoringDisplay journeyId={submissionId} url={scoringUrl} />
          </CollapsibleSection>
        )}

        {/* Form Answers */}
        {formAnswers.length > 0 && (
          <CollapsibleSection
            id="form-answers"
            title="Form Answers"
            description="The user's responses to the form questions"
            icon={<FileText className="h-5 w-5" />}
            defaultOpen={false}
          >
            <div className="space-y-4">
              {formAnswers.map((answer) => {
                const value = answers[answer.question_key];
                let displayValue: string = "";

                if (Array.isArray(value)) {
                  displayValue = value.join(", ");
                } else if (typeof value === "object" && value !== null) {
                  displayValue = JSON.stringify(value, null, 2);
                } else {
                  displayValue = String(value || "N/A");
                }

                return (
                  <div key={answer.id} className="border-l-4 border-l-primary pl-4 space-y-1">
                    <h4 className="font-medium">
                      {answer.field_label_snapshot || answer.question_key}
                    </h4>
                    <p className="text-sm text-muted-foreground">{displayValue}</p>
                  </div>
                );
              })}
            </div>
          </CollapsibleSection>
        )}

        {/* Recommendations */}
        {recommendationsWithPrograms.length > 0 && (
          <CollapsibleSection
            id="recommendations"
            title="Recommendations"
            description="Personalized recommendations based on the user's responses"
            defaultOpen={true}
          >
            <div className="space-y-4">
              {recommendationsWithPrograms.map((recommendation) => (
                <div key={recommendation.id} className="border-l-4 border-l-primary pl-4 space-y-2">
                  <div className="flex items-start gap-4">
                    <div className="shrink-0">{getIcon(recommendation.rank)}</div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className={getPriorityColor(recommendation.rank)}>
                          Priority {recommendation.rank}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-lg">{recommendation.title}</h3>
                      <p className="text-sm text-muted-foreground">{recommendation.summary}</p>
                      {Array.isArray(recommendation.reasons_json) &&
                        recommendation.reasons_json.length > 0 && (
                          <ul className="space-y-1 mt-2">
                            {(recommendation.reasons_json as string[]).map(
                              (reason: string, index: number) => (
                                <li key={index} className="flex items-start gap-2 text-sm">
                                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                                  <span>{reason}</span>
                                </li>
                              )
                            )}
                          </ul>
                        )}
                      {recommendation.program && (
                        <div className="mt-3 p-3 bg-muted/50 rounded-lg">
                          <p className="font-semibold">{recommendation.program.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {recommendation.program.summary}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        )}

        {/* Todos */}
        {todos.length > 0 && (
          <CollapsibleSection
            id="action-items"
            title="Action Items"
            description="Prioritized tasks to drive the user towards their goals"
            icon={<Target className="h-5 w-5 text-blue-600" />}
            defaultOpen={true}
          >
            <div className="space-y-4">
              {todos.map((todo) => (
                <div key={todo.id} className="p-4 rounded-lg border-2">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      {todo.rank}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{todo.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{todo.description}</p>
                      {todo.due_at && (
                        <Badge variant="outline" className="text-xs">
                          <Clock className="h-3 w-3 mr-1" />
                          Due {new Date(todo.due_at).toLocaleDateString()}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        )}

        {/* Milestones */}
        {milestones.length > 0 && (
          <CollapsibleSection
            id="milestones"
            title="Milestones"
            description="Key achievements on the user's growth journey"
            icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
            defaultOpen={true}
          >
            <div className="space-y-4">
              {milestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className="p-4 rounded-lg border bg-linear-to-br from-green-50 to-emerald-50"
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{milestone.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{milestone.summary}</p>
                      {milestone.target_at && (
                        <Badge variant="outline" className="text-xs bg-white">
                          <Calendar className="h-3 w-3 mr-1" />
                          Target: {new Date(milestone.target_at).toLocaleDateString()}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        )}
      </div>
      <ScrollToTop position="top-right" />
    </div>
  );
}