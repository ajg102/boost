"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Brain, Check, Lightbulb, Loader2, Rocket, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * Centered loading screen that visualizes a three-step progress sequence.
 *
 * Displays progressive status for "Processing", "Identifying", and "Generating" with per-step loading and completion states.
 * The progress animation is simulated via timeouts and cleaned up on unmount.
 *
 * @returns A JSX element rendering the loading UI.
 */
export function LoadingScreen() {
  // Progressive loading states
  const [loadingStates, setLoadingStates] = useState({
    processing: false,
    identifying: false,
    generating: false,
  });

  const [completedStates, setCompletedStates] = useState({
    processing: false,
    identifying: false,
    generating: false,
  });

  // Progressive loading effect
  useEffect(() => {
    const timeouts: NodeJS.Timeout[] = [];

    // Start first loading state after half a second
    timeouts.push(
      setTimeout(() => {
        setLoadingStates((prev) => ({ ...prev, processing: true }));
      }, 500)
    );

    // Complete first step and start second after 4s
    timeouts.push(
      setTimeout(() => {
        setCompletedStates((prev) => ({ ...prev, processing: true }));
        setLoadingStates((prev) => ({ ...prev, processing: false, identifying: true }));
      }, 4000)
    );

    // Complete second step and start third after 10s
    timeouts.push(
      setTimeout(() => {
        setCompletedStates((prev) => ({ ...prev, identifying: true }));
        setLoadingStates((prev) => ({ ...prev, identifying: false, generating: true }));
      }, 10000)
    );

    // Cleanup timeouts on unmount
    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, []);

  return (
    <div className="min-h-screen bg-linear-to-br from-background to-muted flex items-center justify-center">
      <Card className="w-full max-w-md mx-auto h-[80vh] min-h-[600px] max-h-[800px]">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
            <Sparkles className="h-8 w-8 text-primary animate-pulse" />
          </div>
          <CardTitle className="text-2xl font-bold text-balance">
            Analyzing Your Responses
          </CardTitle>
          <CardDescription className="text-base text-pretty">
            We're creating your personalized business journey based on your answers.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col justify-between h-full py-8">
          {/* Progress Animation */}
          <div className="space-y-8 flex-1">
            <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/30">
              {completedStates.processing ? (
                <Check className="h-6 w-6 text-green-600" />
              ) : loadingStates.processing ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              ) : (
                <Brain className="h-6 w-6 text-muted-foreground" />
              )}
              <div className="flex-1">
                <p
                  className={
                    completedStates.processing
                      ? "text-green-600 font-medium"
                      : loadingStates.processing
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  }
                >
                  Processing your business stage...
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Analyzing your current position and market context
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/30">
              {completedStates.identifying ? (
                <Check className="h-6 w-6 text-green-600" />
              ) : loadingStates.identifying ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              ) : (
                <Lightbulb className="h-6 w-6 text-muted-foreground" />
              )}
              <div className="flex-1">
                <p
                  className={
                    completedStates.identifying
                      ? "text-green-600 font-medium"
                      : loadingStates.identifying
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  }
                >
                  Identifying growth opportunities...
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Finding strategic areas for improvement and expansion
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/30">
              {completedStates.generating ? (
                <Check className="h-6 w-6 text-green-600" />
              ) : loadingStates.generating ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              ) : (
                <Rocket className="h-6 w-6 text-muted-foreground" />
              )}
              <div className="flex-1">
                <p
                  className={
                    completedStates.generating
                      ? "text-green-600 font-medium"
                      : loadingStates.generating
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  }
                >
                  Generating recommendations...
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Creating actionable steps tailored to your business
                </p>
              </div>
            </div>
          </div>

          {/* Bottom section with additional info */}
        </CardContent>
        <div className="pt-6">
          <div className="text-center space-y-2">
            <div className="flex justify-center space-x-1">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
              <div
                className="w-2 h-2 bg-primary/60 rounded-full animate-pulse"
                style={{ animationDelay: "0.2s" }}
              ></div>
              <div
                className="w-2 h-2 bg-primary/30 rounded-full animate-pulse"
                style={{ animationDelay: "0.4s" }}
              ></div>
            </div>
            <p className="text-xs text-muted-foreground">This usually takes 30-60 seconds</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
