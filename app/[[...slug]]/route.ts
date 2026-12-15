import { NextResponse } from "next/server";
import { handleShawarmaProxyRequest } from "@/lib/shawarma-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await context.params;

  // Keep /?dev=1 or /?tab=... accessible via /dev just like nice-one & btech
  if (!slug || slug.length === 0) {
    const url = new URL(request.url);
    if (url.searchParams.has("dev") || url.searchParams.has("tab")) {
      return NextResponse.redirect(new URL(`/dev${url.search}`, request.url));
    }
  }

  return handleShawarmaProxyRequest(request, slug);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await context.params;
  return handleShawarmaProxyRequest(request, slug);
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await context.params;
  return handleShawarmaProxyRequest(request, slug);
}
