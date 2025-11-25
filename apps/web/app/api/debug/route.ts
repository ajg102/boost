import { startExecution } from "app/actions/workflow/startExecution";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const workflowId = "b0f8b7b3-5fa9-43bb-975b-863e74ef16b9";
  const journeySessionId = "fa7f0863-0b5d-46ca-a574-2de1ac569a1f";
  await startExecution(workflowId, { journeySessionId });
  return NextResponse.json({ success: true });
}
