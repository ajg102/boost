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
 * Validates the bug report data, logs it, and sends an email alert to the admin.
 * Returns a success response to the user.
 */
export async function POST(req: NextRequest) {
  const result = await safeAction(async () => {
    // …rest of safeAction callback…
    const body = await req.json();
    const validatedData = bugReportSchema.parse(body);

    const session = await auth();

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
  });

  if (isErr(result)) {
    return NextResponse.json(result.error, { status: result.error.status });
  }

  return NextResponse.json(result.data, { status: 200 });
}

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}
