import { execSync } from "node:child_process";
import type { NextConfig } from "next";
import { SHOP_PAGES } from "./lib/hosts";

// What this build is made of, so a recorded error says in which version it began. Vercel gives it to us; on your own computer git does.
const git = (args: string) => { try { return execSync(`git ${args}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
process.env.RELEASE ??= `${(process.env.VERCEL_GIT_COMMIT_SHA || git("rev-parse HEAD") || "unknown").slice(0, 7)} ${new Date().toISOString()}`;

const shop = process.env.SHOP === "1", site = [{ type: "host" as const, value: process.env.SITE_HOST || "localhost" }];

const config: NextConfig = {
  poweredByHeader: false,
  env: { RELEASE: process.env.RELEASE, SHOP: shop ? "1" : "" },
  // The shop's addresses end in a slash and the app's do not. proxy.ts takes care of both.
  skipTrailingSlashRedirect: shop,
  redirects: async () => !shop ? [] : [
    ...(process.env.SITE_HOST?.startsWith("www.") ? [{ source: "/:path*", has: [{ type: "host" as const, value: "ezd-aiagent.vercel.app" }], destination: `https://${process.env.SITE_HOST}/:path*`, permanent: false }] : []),
    // The account pages used to be under /dashboard
    { source: "/dashboard/:path*", destination: "/account/:path*", permanent: false }
  ],
  experimental: { serverActions: { allowedOrigins: process.env.SITE_HOST ? [process.env.SITE_HOST] : [] } },
  headers: async () => [{ source: "/:path*", headers: [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Sends no page path to other sites, so an invite link cannot leak.
    { key: "Referrer-Policy", value: "strict-origin" },
    { key: "X-Robots-Tag", value: "noindex, nofollow" }
  ] },
  // Search engines may show the shop, but not the account and team pages
  ...(shop ? ["/", `/:page(${SHOP_PAGES.join("|")})/`, "/assets/:path*"].map(source => ({ source, has: site, headers: [{ key: "X-Robots-Tag", value: "all" }] })) : [])]
};
export default config;
