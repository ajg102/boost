"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { CheckCircle2 } from "lucide-react";

/**
 * Renders a success page shown after a successful OAuth integration flow.
 *
 * Displays a success icon, title "Integration Successful", and a message
 * informing the user they can close the page.
 *
 * @returns A React element representing the integration success page.
 */
function IntegrationSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
            <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-500" />
          </div>
          <CardTitle className="text-2xl font-bold">Integration Successful</CardTitle>
          <CardDescription>
            Your integration has been successfully configured and is ready to use.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-sm text-muted-foreground">
            You can now close this page and return to your dashboard.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default IntegrationSuccessPage;
