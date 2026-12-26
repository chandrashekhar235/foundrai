import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  if (
    !path.length ||
    !["auth", "analyze", "analyses", "health"].includes(path[0])
  )
    return NextResponse.json(
      { success: false, message: "Endpoint not found." },
      { status: 404 },
    );
  const origin = request.headers.get("origin");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
    origin &&
    origin !== request.nextUrl.origin
  )
    return NextResponse.json(
      { success: false, message: "Request origin is not allowed." },
      { status: 403 },
    );
  const backend = (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:5001"
  )
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");
  let target: URL;
  try {
    target = new URL(
      `${backend}/api/${path.map(encodeURIComponent).join("/")}`,
    );
    if (
      !["http:", "https:"].includes(target.protocol) ||
      target.username ||
      target.password
    )
      throw new Error("Invalid backend");
    target.search = request.nextUrl.search;
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "The API service is not configured correctly.",
      },
      { status: 503 },
    );
  }
  try {
    const headers = new Headers({ Accept: "application/json" });
    for (const name of ["cookie", "content-type", "origin"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const forwarded = request.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim();
    if (forwarded) headers.set("x-forwarded-for", forwarded);
    const hasBody = !["GET", "HEAD"].includes(request.method);
    const body = hasBody ? await request.text() : undefined;
    if (body && new TextEncoder().encode(body).length > 65536)
      return NextResponse.json(
        { success: false, message: "Request is too large." },
        { status: 413 },
      );
    const response = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(75000)]),
    });
    const isJSON = response.headers
      .get("content-type")
      ?.includes("application/json");
    if (!isJSON && response.status !== 204) {
      return NextResponse.json(
        {
          success: false,
          message:
            response.status === 429
              ? "The API service is busy or waking up. Please try again shortly."
              : "The API service is temporarily unavailable. Please try again shortly.",
        },
        {
          status: response.status === 429 ? 429 : 503,
          headers: {
            "Retry-After": response.headers.get("retry-after") || "30",
          },
        },
      );
    }
    const outputHeaders = new Headers({
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    for (const cookie of response.headers.getSetCookie())
      outputHeaders.append("Set-Cookie", cookie);
    const retry = response.headers.get("retry-after");
    if (retry) outputHeaders.set("Retry-After", retry);
    return new NextResponse(
      response.status === 204 ? null : await response.text(),
      { status: response.status, headers: outputHeaders },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        message:
          "The API service could not be reached. Please try again shortly.",
      },
      { status: 503, headers: { "Retry-After": "30" } },
    );
  }
}
export { proxy as GET, proxy as POST, proxy as OPTIONS };
