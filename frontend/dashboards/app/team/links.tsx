import { call } from "@/lib/orders";
import type { Link } from "../nav";
import type { Badges } from "@/lib/workspace";

// The part of the menu that all three team dashboards share
export const WORKSPACE: [string, string, string, string][] = [["approvals", "Approvals", "/approvals", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6"], ["projects", "Projects", "/projects", "M3 6h7l2 3h9v11H3z"], ["board", "Tickets", "/board", "M4 4h4v16H4zM10 4h4v11h-4zM16 4h4v7h-4z"], ["developers", "Developers", "/developers", "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"],
  ["chat", "Team chat", "/chat/all", "M3 4h13v9H8l-5 4zM19 9h2v11l-4-3h-6v-1"], ["notifications", "Notifications", "/notifications", "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21.500h4"]];
export const badges = () => call<Badges>("team_badges");
const WORDS: Record<string, string> = { approvals: "waiting", board: "for you", chat: "new", notifications: "new" };

export const workLinks = (count: Badges, names: Record<string, string> = {}, lead = true): Link[] => WORKSPACE.filter(p => lead || p[0] !== "approvals").map(([key, name, href, icon]) => ({ key, name: names[key] ?? name, href, icon, count: count[key as keyof Badges] ?? 0, word: WORDS[key] }));
