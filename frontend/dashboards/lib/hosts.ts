// The three team addresses. Each has its own sign-in, because browsers keep cookies apart per address.
export const TEAM = { admin: "admin", owner: "super_admin", dev: "developer" } as const;
export type TeamHost = keyof typeof TEAM;
// Each team signs in on its own page. It opens only on that team's address.
export const LOGIN: Record<TeamHost, string> = { admin: "/admin-login", owner: "/super-admin-login", dev: "/developer-login" };
export type Role = "builder" | "admin" | "super_admin" | "developer";

export const ROLE_NAMES: Record<Role, string> = { builder: "Agent seller", admin: "Admin", super_admin: "Super admin", developer: "Core developer" };

// What an admin may do. Each admin has one or more.
export type Power = "orders" | "reviews" | "support";
export const POWERS: [Power, string, string][] = [["orders", "Orders", "Quotes, order steps, payments and refunds"], ["reviews", "Reviews", "Agent sellers, agents, payouts and the shop"], ["support", "Support", "Tickets from buyers"]];

// On the live site each team address is set by name, for example admin.ezydhandha.com. Without that, it is admin., owner. or dev. in front of any address.
const SET: Record<TeamHost, string | undefined> = { admin: process.env.ADMIN_HOST, owner: process.env.OWNER_HOST, dev: process.env.DEV_HOST };

// After a form is sent, Next.js loads the next page through its own address and keeps the real one in x-forwarded-host.
const came = (h: Headers) => h.get("x-forwarded-host") ?? h.get("host") ?? "";
type Headers = { get(name: string): string | null };
// The address people see. The live website passes account pages on to this app, and Vercel then tells us this app's own address, so we use the website's.
export const hostOf = (h: Headers) => process.env.VERCEL_ENV === "production" && process.env.SITE_HOST && !teamHost(h) ? process.env.SITE_HOST : came(h);

export function teamHost(h: Headers): TeamHost | null {
  const host = came(h), first = host.split(".")[0], set = (Object.keys(SET) as TeamHost[]).find(t => SET[t] === host);
  if (set) return set;
  return first in TEAM ? (first as TeamHost) : null;
}

// The address of a team dashboard, or of the website for a seller, starting from the super admin's own address
export function roleHost(role: Role, here: string): string {
  const team = (Object.keys(TEAM) as TeamHost[]).find(t => TEAM[t] === role), plain = here.replace(/^owner\./, "");
  return team ? SET[team] ?? `${team}.${plain}` : process.env.VERCEL_ENV === "production" && process.env.SITE_HOST || plain;
}

export const loginPath = (role: Role) => { const team = (Object.keys(TEAM) as TeamHost[]).find(t => TEAM[t] === role); return team ? LOGIN[team] : "/sign-in"; };

// The shop's own pages, when it is served together with this app (see build-live.mjs)
export const SHOP_PAGES = ["agent", "bots", "clinics", "coaching-and-tuition", "how-it-works", "online-shops", "order", "real-estate", "restaurants", "salons-and-gyms"];

// Only a path inside this site, so a link cannot send someone elsewhere after sign-in.
export function safePath(next: unknown, fallback = ""): string {
  return typeof next === "string" && /^\/(?![/\\])[\w\-./]*$/.test(next) ? next : fallback;
}
