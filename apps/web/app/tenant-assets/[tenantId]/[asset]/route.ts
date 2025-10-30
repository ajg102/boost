import { appEnvSchema } from "@boost/config/web";
import { HeadObjectCommand } from "@aws-sdk/client-s3";
import { NextRequest, NextResponse } from "next/server";

import { getS3Client, getS3Object } from "services/aws/s3";

const CACHE_CONTROL = "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800";

function sanitizeEtag(etag?: string | null) {
  return etag ? etag.replace(/"/g, "") : undefined;
}

function normalizeIfNoneMatch(header: string | null) {
  if (!header) return undefined;
  return header.replace(/^W\//, "").replace(/"/g, "");
}

function validateTenantId(tenantId: string) {
  return /^[A-Za-z0-9_-]+$/.test(tenantId);
}

function validateAssetName(asset: string) {
  return /^[A-Za-z0-9._-]+\.[A-Za-z0-9]+$/.test(asset);
}

function buildHeaders({
  contentType,
  cacheControl,
  etag,
  lastModified,
  contentLength,
}: {
  contentType?: string | null;
  cacheControl?: string | null;
  etag?: string;
  lastModified?: Date;
  contentLength?: number;
}) {
  const headers = new Headers();
  headers.set("Cache-Control", cacheControl || CACHE_CONTROL);
  headers.set("CDN-Cache-Control", cacheControl || CACHE_CONTROL);
  headers.set("X-Content-Type-Options", "nosniff");
  if (contentType) headers.set("Content-Type", contentType);
  if (etag) headers.set("ETag", `"${etag}"`);
  if (lastModified) headers.set("Last-Modified", lastModified.toUTCString());
  if (contentLength !== undefined) headers.set("Content-Length", contentLength.toString());
  return headers;
}

async function handleRequest(
  request: NextRequest,
  params: { tenantId: string; asset: string },
  method: "GET" | "HEAD"
) {
  const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
  if (!bucketName) {
    return NextResponse.json({ error: "Asset storage not configured" }, { status: 503 });
  }

  const tenantId = params.tenantId;
  const asset = decodeURIComponent(params.asset);

  if (!validateTenantId(tenantId) || !validateAssetName(asset)) {
    return NextResponse.json({ error: "Invalid asset reference" }, { status: 400 });
  }

  const key = `tenants/${tenantId}/${asset}`;
  const client = getS3Client();

  let head;
  try {
    head = await client.send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    );
  } catch (error) {
    const metadata =
      typeof error === "object" && error
        ? (error as { $metadata?: { httpStatusCode?: number } })
        : undefined;
    if (metadata?.$metadata?.httpStatusCode === 404) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }
    console.error("tenant-assets head error", error);
    return NextResponse.json({ error: "Failed to load asset" }, { status: 500 });
  }

  const etag = sanitizeEtag(head.ETag);
  const ifNoneMatch = normalizeIfNoneMatch(request.headers.get("if-none-match"));
  const headers = buildHeaders({
    contentType: head.ContentType,
    cacheControl: head.CacheControl,
    etag,
    lastModified: head.LastModified,
    contentLength: head.ContentLength,
  });

  if (etag && ifNoneMatch && ifNoneMatch === etag) {
    return new NextResponse(null, { status: 304, headers });
  }

  if (method === "HEAD") {
    return new NextResponse(null, { status: 200, headers });
  }

  const object = await getS3Object({ bucketName, key });
  if (!object.success || !object.body) {
    console.error("tenant-assets get error", object.error);
    return NextResponse.json({ error: "Failed to load asset" }, { status: 500 });
  }

  const responseHeaders = buildHeaders({
    contentType: object.contentType ?? head.ContentType,
    cacheControl: object.cacheControl ?? head.CacheControl,
    etag: object.etag ?? etag,
    lastModified: object.lastModified ?? head.LastModified,
    contentLength: head.ContentLength,
  });

  return new NextResponse(object.body, {
    status: 200,
    headers: responseHeaders,
  });
}

export async function GET(request: NextRequest, { params }: { params: { tenantId: string; asset: string } }) {
  return handleRequest(request, params, "GET");
}

export async function HEAD(
  request: NextRequest,
  { params }: { params: { tenantId: string; asset: string } }
) {
  return handleRequest(request, params, "HEAD");
}
