import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { ArrowRight, Loader2 } from "lucide-react";

/**
 * Displays a centered loading card indicating redirection to the intake form.
 *
 * Renders a full-screen container with a centered Card showing a spinner, the
 * title "Redirecting to Intake", a description "Taking you to the intake form...",
 * and a pulsing arrow with "Please wait".
 */
export default function Loading() {
  return (
    <div className="min-h-screen bg-linear-to-br from-background to-muted flex items-center justify-center p-4">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
          </div>
          <CardTitle className="text-xl font-bold text-balance">Redirecting to Intake</CardTitle>
          <CardDescription className="text-base text-pretty">
            Taking you to the intake form...
          </CardDescription>
        </CardHeader>

        <CardContent className="text-center">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <ArrowRight className="h-4 w-4 animate-pulse" />
            <span className="text-sm">Please wait</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}