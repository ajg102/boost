"use client";
import { JourneySession } from "@boost/types";
import { startJourney } from "app/actions/journey/startJourney";
import { useTheme } from "components/theme-provider";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { ArrowRight, Sparkles } from "lucide-react";
import { isErr } from "models/error/utils";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

type TenantLandingPageProps = {
  journeyState: "completed" | "active" | "new";
  questionCount: number;
  entryFormId: string;
  tenantId: string;
  existingJourney: JourneySession | undefined;
  formTitle: string;
  formDescription: string | null;
};

/**
 * Render a tenant-specific landing page that presents assessment statistics and actions to start, continue, or view a journey.
 *
 * The component displays question, time, and possibility summaries and conditionally renders action buttons based on `journeyState`. Action handlers navigate to intake routes on success and surface errors via toasts when a journey cannot be started or found.
 *
 * @param journeyState - Current journey state; determines which action buttons are shown ("completed" | "active" | "new")
 * @param questionCount - Number of questions in the assessment shown on the page
 * @param entryFormId - Identifier for the entry form used when starting a new journey
 * @param tenantId - Tenant identifier used when starting a new journey
 * @param existingJourney - Optional existing journey session; used to continue or view results when present
 * @param formTitle - Title of the form used in the page header
 * @param formDescription - Description of the form used in the page description
 * @returns The React element for the tenant landing page component
 */
function TenantLandingPage({
  journeyState = "new",
  questionCount,
  entryFormId,
  tenantId,
  existingJourney,
  formTitle,
  formDescription,
}: TenantLandingPageProps) {
  const router = useRouter();
  const params = useParams<{ tenantSlug: string }>();
  const { theme, tenant } = useTheme();
  const onStart = async () => {
    const result = await startJourney({
      entryFormId,
      newJourney: true,
      tenantId,
      tenantSlug: params.tenantSlug,
    });
    if (!result) return;
    if (isErr(result)) {
      toast.error(result.error.message);
      return;
    }
    if (!result.data.journey_session) {
      toast.error("Failed to start journey");
      return;
    }
    router.push(`/intake/${result.data.journey_session.id}`);
  };

  const onContinue = async () => {
    if (!existingJourney) {
      toast.error("No journey found");
      return;
    }
    router.push(`/intake/${existingJourney.id}`);
  };

  const onViewResults = async () => {
    if (!existingJourney) {
      toast.error("No journey found");
      return;
    }
    router.push(`/intake/${existingJourney.id}/results`);
  };
  return (
    <div className="bg-linear-to-br h-full flex-1 from-background via-muted/30 to-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto p-4 bg-primary/10 rounded-full w-fit">
            {theme.logoUrl ? (
              <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full">
                <Image
                  src={theme.logoUrl}
                  alt={tenant ? `${tenant.display_name} logo` : "Logo"}
                  fill
                  sizes="48px"
                  className="object-contain"
                  priority
                />
              </div>
            ) : (
              <Sparkles className="h-12 w-12 text-primary" />
            )}
          </div>
          <CardTitle className="text-4xl font-bold text-balance">
            {formTitle || "Discover Your Entrepreneurial Journey"}
          </CardTitle>
          <CardDescription className="text-lg text-pretty">
            {formDescription ||
              "Take our comprehensive assessment to receive personalized recommendations and a roadmap tailored to your goals."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div className="space-y-2">
              <div className="text-2xl font-bold text-primary">{questionCount}</div>
              <div className="text-sm text-muted-foreground">Questions</div>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-bold text-primary">5</div>
              <div className="text-sm text-muted-foreground">Minutes</div>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-bold text-primary">Unlimited</div>
              <div className="text-sm text-muted-foreground">Possibilities</div>
            </div>
          </div>

          {/* Dynamic button rendering based on journey state */}
          {journeyState === "completed" && (
            <div className="space-y-3">
              <Button
                onClick={onViewResults}
                size="lg"
                className="w-full text-lg py-6 flex items-center gap-2 cursor-pointer"
              >
                View Your Journey
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button
                onClick={onStart}
                variant="outline"
                size="lg"
                className="w-full text-lg py-6 flex items-center gap-2 cursor-pointer"
              >
                Start New Assessment
                <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          )}

          {journeyState === "active" && (
            <div className="space-y-3">
              <Button
                onClick={onContinue}
                size="lg"
                className="w-full text-lg py-6 flex items-center gap-2 cursor-pointer"
              >
                Continue Assessment
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button
                onClick={onStart}
                variant="outline"
                size="lg"
                className="w-full text-lg py-6 flex items-center gap-2 cursor-pointer"
              >
                Start New Assessment
                <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          )}

          {journeyState === "new" && (
            <Button
              onClick={onStart}
              size="lg"
              className="w-full text-lg py-6 flex items-center gap-2 cursor-pointer"
            >
              Start Your Assessment
              <ArrowRight className="h-5 w-5" />
            </Button>
          )}

          <p className="text-xs text-center text-muted-foreground">Progress auto-saves</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default TenantLandingPage;
