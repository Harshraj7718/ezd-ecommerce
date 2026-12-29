import { execSync } from "node:child_process";
import type { NextConfig } from "next";

// What this build is made of, so a recorded error says in which version it began. Vercel gives it to us; on your own computer git does.
const git = (args: string) => { try { return execSync(`git ${args}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
process.env.RELEASE ??= `${(process.env.VERCEL_GIT_COMMIT_SHA || git("rev-parse HEAD") || "unknown").slice(0, 7)} ${new Date().toISOString()}`;

const config: NextConfig = {
  poweredByHeader: false,
  env: { RELEASE: process.env.RELEASE },
  experimental: { serverActions: { allowedOrigins: process.env.SITE_HOST ? [process.env.SITE_HOST] : [] } },
  headers: async () => [{ source: "/:path*", headers: [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Sends no page path to other sites, so an invite link cannot leak.
    { key: "Referrer-Policy", value: "strict-origin" },
    { key: "X-Robots-Tag", value: "noindex, nofollow" }
  ] }]
};
export default config;
