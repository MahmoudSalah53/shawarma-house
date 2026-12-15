import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHAWARMA_HOST = "order.shawarmahouse.com.sa";
const SHAWARMA_ORIGIN = `https://${SHAWARMA_HOST}`;

const ALLOWED_HOSTS = new Set([
  "api.solo.skylinedynamics.com",
  "preprod-api.foodics-online.dev",
  "order.shawarmahouse.com.sa",
  "cdn.getsolo.io",
  "s3.eu-west-1.amazonaws.com",
]);

const FORWARDED_REQUEST_HEADERS = [
  "content-type",
  "authorization",
  "accept-language",
  "solo-app",
  "x-api-key",
  "x-fo-recaptcha",
  "x-requested-with",
];

function normalizeTargetUrl(rawTarget: string, requestHost: string): URL | null {
  let targetUrl: URL;
  try {
    targetUrl = new URL(rawTarget);
  } catch {
    return null;
  }

  if (!ALLOWED_HOSTS.has(targetUrl.hostname)) {
    return null;
  }

  // Ensure Solo multi-tenant domain lookup always resolves to Shawarma House
  const filterUrl = targetUrl.searchParams.get("filter[url]");
  if (
    filterUrl &&
    (filterUrl === "localhost" ||
      filterUrl === "127.0.0.1" ||
      filterUrl === requestHost ||
      filterUrl.endsWith(".local"))
  ) {
    targetUrl.searchParams.set("filter[url]", SHAWARMA_HOST);
  }

  return targetUrl;
}

async function handleProxy(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url);
  const rawTarget = reqUrl.searchParams.get("url");

  if (!rawTarget) {
    return NextResponse.json(
      { error: "Missing url parameter" },
      { status: 400 },
    );
  }

  const targetUrl = normalizeTargetUrl(rawTarget, reqUrl.hostname);
  if (!targetUrl) {
    return NextResponse.json(
      { error: "Invalid or disallowed upstream host" },
      { status: 403 },
    );
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const bodyBuffer = hasBody ? await request.arrayBuffer() : undefined;

  const headers: Record<string, string> = {
    Origin: SHAWARMA_ORIGIN,
    Referer: `${SHAWARMA_ORIGIN}/`,
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept:
      request.headers.get("accept") || "application/json, text/plain, */*",
  };

  for (const h of FORWARDED_REQUEST_HEADERS) {
    const val = request.headers.get(h);
    if (val) headers[h] = val;
  }

  try {
    const upstreamRes = await fetch(targetUrl.toString(), {
      method,
      headers,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: "no-store",
    });

    const resBody =
      method === "HEAD" ? null : await upstreamRes.arrayBuffer();
    const resHeaders = new Headers({
      "Content-Type":
        upstreamRes.headers.get("content-type") ||
        "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    });

    return new NextResponse(resBody, {
      status: upstreamRes.status,
      headers: resHeaders,
    });
  } catch (error) {
    console.error(
      "[Shawarma Upstream Proxy] Error:",
      targetUrl.toString(),
      error,
    );
    return NextResponse.json(
      { error: "Upstream request failed" },
      { status: 502 },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
export const PATCH = handleProxy;

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
