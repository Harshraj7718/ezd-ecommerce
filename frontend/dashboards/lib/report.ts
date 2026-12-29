import { after } from "next/server";

// Records one error, or counts one visit to the website. The team sees it inside the project of the platform. The database takes personal details out before it saves.
// This must never break the page it reports about, so every failure here is swallowed.
export async function tellDevelopers(name: "report_error" | "count_visit", args: object): Promise<boolean> {
  if (!process.env.REPORT_KEY) return false;
  try {
    const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/${name}`, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(3000),
      headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_PUBLISHABLE_KEY! }, body: JSON.stringify({ p_key: process.env.REPORT_KEY, ...(name === "report_error" && { p_release: process.env.RELEASE }), ...args }) });
    return r.ok && await r.json() === true;
  } catch { return false; }
}

// Messages written in our own database functions are safe to show. Anything else goes to the developers instead.
export function safeError(name: string, e: { code?: string; message: string }, other = "Something went wrong. Please try again."): string {
  if (e.code === "P0001" || e.code === "42501") return e.message;
  after(() => tellDevelopers("report_error", { p_source: "action", p_page: name, p_message: `The database answered with code ${e.code || "none"}` }));
  return other;
}
