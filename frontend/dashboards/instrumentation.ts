import type { Instrumentation } from "next";
import { tellDevelopers } from "./lib/report";

// Runs for every error on the server. Only the pattern of the page is sent, such as /orders/[id], never the address itself.
export const onRequestError: Instrumentation.onRequestError = async (error, _, context) => {
  const e = error as { message?: string; digest?: string };
  await tellDevelopers("report_error", { p_source: context.routeType === "action" ? "action" : "page", p_page: context.routePath, p_message: e?.message ?? String(error), p_digest: e?.digest ?? "" });
};
