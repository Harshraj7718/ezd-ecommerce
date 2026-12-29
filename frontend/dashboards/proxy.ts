import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { LOGIN, SHOP_PAGES, teamHost } from "./lib/hosts";

// Two jobs: keep the sign-in fresh, and show the right pages for each address.
// It does not decide who may see what. Each page and the database do that.
export async function proxy(request: NextRequest) {
  const url = request.nextUrl.clone(), path = url.pathname, team = teamHost(request.headers);
  if (process.env.SHOP && !team) {
    const to = new URL(request.url), page = path.replace(/^\/|\/$/g, "");
    if (path === "/" || SHOP_PAGES.includes(page)) {
      if (!to.pathname.endsWith("/")) { to.pathname += "/"; return NextResponse.redirect(to, 308); }
      to.pathname += "index.html"; return NextResponse.rewrite(to);
    }
    if (path.length > 1 && path.endsWith("/")) { to.pathname = path.slice(0, -1); return NextResponse.redirect(to, 308); }
  }
  const jar: { name: string; value: string; options: object }[] = [], extra: Record<string, string> = {};

  const supabase = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => { list.forEach(c => { request.cookies.set(c.name, c.value); jar.push(c); }); Object.assign(extra, headers); }
    }
  });
  await supabase.auth.getClaims();

  const teamPage = /^\/(admin|owner|dev)(\/|$)/.test(path);
  // These work the same on every address. On a team address, anything else is a page of that team.
  const doors = /^\/(sign-in|check-email|forgot|new-password|my-details|code|invite|auth|signed-out|api\/problem|api\/team)(\/|$)/.test(path);
  const options = { request: { headers: request.headers } };
  let response: NextResponse;
  if (teamPage) { url.pathname = "/page-not-found"; response = NextResponse.rewrite(url, options); }
  else if (team && path === LOGIN[team]) { url.pathname = "/sign-in"; response = NextResponse.rewrite(url, options); }
  else if (team && path === "/sign-in" && request.method === "GET") { url.pathname = LOGIN[team]; response = NextResponse.redirect(url); }
  else if (Object.values(LOGIN).includes(path)) { url.pathname = "/page-not-found"; response = NextResponse.rewrite(url, options); }
  else if (team && !doors) { url.pathname = `/${team}${path === "/" ? "" : path}`; response = NextResponse.rewrite(url, options); }
  else if (path === "/") { url.pathname = "/account"; response = NextResponse.redirect(url); }
  else response = NextResponse.next(options);

  jar.forEach(c => response.cookies.set(c.name, c.value, c.options));
  Object.entries(extra).forEach(([k, v]) => response.headers.set(k, v));
  return response;
}

export const config = { matcher: ["/((?!_next/|assets/).*)"] };
