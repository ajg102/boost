import { auth } from "auth";
import { safeAction } from "models/error";
import { isErr } from "models/error/utils";
import { NextRequest, NextResponse } from "next/server";
import { getAlertService } from "services/alerting/sns-alert-service";
import * as z from "zod";

// Request validation schema
const bugReportSchema = z.object({
  message: z.string().min(1).max(1000),
  userAgent: z.string().optional(),
  url: z.url().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Handle bug report submissions from users.
 *
 * Validates input, authenticates the requester, notifies administrators via the alert service, and logs the report.
 *
 * @returns An object with `success: true` and a submission message on success; on error, an error object with an HTTP status is returned to the client.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const result = await safeAction(
    async () => {
      const validatedData = bugReportSchema.parse(body);

      // Send email alert
      const alertService = getAlertService();
      await alertService.sendBugReportAlert({
        message: validatedData.message,
        userId: session?.user.id,
        userAgent: validatedData.userAgent,
        url: validatedData.url,
        metadata: validatedData.metadata,
      });

      // Log the bug report for record keeping
      console.log("Bug report received:", {
        message: validatedData.message,
        userId: session?.user.id,
        userAgent: validatedData.userAgent,
        url: validatedData.url,
        timestamp: new Date().toISOString(),
      });

      return {
        success: true,
        message: "Bug report submitted successfully",
      };
    },
    {
      params: body,
      metricName: "api.bugReport",
      session,
    }
  );

  if (isErr(result)) {
    return NextResponse.json(result.error, { status: result.error.status });
  }

  return NextResponse.json(result.data, { status: 200 });
}

/**
 * Responds to HEAD requests with HTTP 200 and no body.
 *
 * @returns A NextResponse with status 200 and no body.
 */
export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}
