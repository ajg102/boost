import { SQSClient, SendMessageBatchCommand } from "@aws-sdk/client-sqs";
import { appEnvSchema } from "@boost/config/web";
import { auth } from "auth";
import { NextRequest, NextResponse } from "next/server";

const isLocal = process.env.USE_LOCALSTACK === "1";

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: isLocal ? "http://localhost:4566" : undefined,
  credentials: isLocal ? { accessKeyId: "test", secretAccessKey: "test" } : undefined,
});

/**
 * Enqueues one or more event objects to an AWS SQS queue.
 *
 * Normalizes the JSON request body (single event or array) into batches of up to 10 SQS entries and sends them with session and user metadata.
 *
 * @returns A JSON object: `{ ok: true, enqueued }` where `enqueued` is the number of messages successfully sent; or `{ ok: false, error }` on failure.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user.id) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const items = Array.isArray(body) ? body : [body];

    if (!process.env.EVENTS_QUEUE_URL) {
      return NextResponse.json({ ok: false, error: "Missing EVENTS_QUEUE_URL" }, { status: 500 });
    }
    if (items.length === 0) {
      return NextResponse.json({ ok: false, error: "No events provided" }, { status: 400 });
    }

    // cap to 10 per batch (SQS limit)
    const toEntry = (e: any, i: number) => ({
      Id: `${Date.now()}-${i}`,
      MessageBody: JSON.stringify({
        tenant_id: e?.tenant_id ?? e?.tenantId ?? "00000000-0000-0000-0000-000000000000", // Default UUID if not provided
        program_id: e?.program_id ?? e?.programId ?? null,
        user_id: session.user.id,
        name: String(e?.name ?? e?.eventName ?? "event"),
        props_json: e.props ?? e.props_json ?? {},
        request_id: null,
        correlation_id: null,
        ts: e.ts ?? new Date().toISOString(),
      }),
    });

    // Chunk into batches of 10 (SQS limit)
    const batches: Array<{ Entries: any[] }> = [];
    for (let i = 0; i < items.length; i += 10) {
      const slice = items.slice(i, i + 10);
      batches.push({ Entries: slice.map((e: any, j: number) => toEntry(e, i + j)) });
    }

    if (appEnvSchema.APP_ENV === "local") {
      return NextResponse.json({ ok: true, enqueued: items.length });
    }

    let enqueued = 0;
    for (const b of batches) {
      const res = await sqs.send(
        new SendMessageBatchCommand({
          QueueUrl: process.env.EVENTS_QUEUE_URL!,
          Entries: b.Entries,
        })
      );
      enqueued += res.Successful?.length ?? 0;
      if ((res.Failed?.length ?? 0) > 0) {
        // optionally log or surface partial failure detail
      }
    }

    return NextResponse.json({ ok: true, enqueued });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || "bad request" }, { status: 400 });
  }
}

/**
 * Responds to HEAD requests with a 200 status and prevents caching.
 *
 * @returns A Response with HTTP status 200 and a `cache-control: no-store` header.
 */
export async function HEAD() {
  return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
}
