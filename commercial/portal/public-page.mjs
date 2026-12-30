// Deliver the static shell with security headers before any customer access is enabled.
// The origin subrequest contains no invitation/query, authentication cookie or visitor headers.
export const portalPageHeaders = {
  "Cache-Control": "private, no-store, no-transform",
  "Content-Type": "text/html; charset=utf-8",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
};
export async function portalPage(request, env, fetcher = fetch) {
  const url = new URL(request.url);
  if (
    url.origin !== env.PUBLIC_ORIGIN ||
    !(url.pathname === "/portal" || url.pathname.startsWith("/portal/"))
  )
    return null;
  if (!["GET", "HEAD"].includes(request.method))
    return new Response("Method not allowed.", {
      status: 405,
      headers: portalPageHeaders,
    });
  if (url.pathname === "/portal")
    return new Response(null, {
      status: 308,
      headers: {
        ...portalPageHeaders,
        Location: env.PUBLIC_ORIGIN + "/portal/",
      },
    });
  if (url.pathname !== "/portal/")
    return new Response("Not found.", {
      status: 404,
      headers: portalPageHeaders,
    });
  try {
    // Cloudflare same-zone origin fetch bypasses this Worker route. Never forward private request headers.
    const source = await fetcher(env.PUBLIC_ORIGIN + "/portal/", {
      method: request.method,
      redirect: "manual",
      headers: { Accept: "text/html", "Cache-Control": "no-cache" },
      signal: AbortSignal.timeout(10000),
    });
    if (
      !source.ok ||
      !source.headers.get("Content-Type")?.startsWith("text/html")
    )
      throw Error();
    return new Response(request.method === "HEAD" ? null : await source.text(), {
      headers: portalPageHeaders,
    });
  } catch {
    return new Response(
      "Customer access is being prepared. Please contact projects@velvetandpixel.com.",
      { status: 503, headers: portalPageHeaders },
    );
  }
}
