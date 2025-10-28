import { SQSClient, SendMessageBatchCommand } from "@aws-sdk/client-sqs";
import { auth } from "auth";
import { NextRequest, NextResponse } from "next/server";

const isLocal = process.env.USE_LOCALSTACK === "1";

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: isLocal ? "http://localhost:4566" : undefined,
  credentials: isLocal ? { accessKeyId: "test", secretAccessKey: "test" } : undefined,
});

/**
 * HTTP POST handler that enqueues one or more event objects to an AWS SQS queue.
 *
 * Accepts a JSON body (either a single event or an array of events), normalizes it to an array,
 * and sends the events in SQS batch requests (up to 10 entries per batch). Each SQS message
 * contains session_id, user_id, name (defaults to "event"), props_json, and ts (defaults to now).
 *
 * Requires the EVENTS_QUEUE_URL environment variable to be set. Returns a JSON NextResponse with
 * { ok: true, enqueued } on success where `enqueued` is the number of messages successfully sent.
 * On failure it returns { ok: false, error } with an appropriate HTTP status (400 or 500).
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
        session_id: session.id,
        user_id: session.user.id,
        name: String(e.name || "event"),
        props_json: e.props ?? e.props_json ?? {},
        ts: e.ts ?? new Date().toISOString(),
      }),
    });

    // Chunk into batches of 10 (SQS limit)
    const batches: Array<{ Entries: any[] }> = [];
    for (let i = 0; i < items.length; i += 10) {
      const slice = items.slice(i, i + 10);
      batches.push({ Entries: slice.map((e: any, j: number) => toEntry(e, i + j)) });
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

export async function HEAD() {
  return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
}
