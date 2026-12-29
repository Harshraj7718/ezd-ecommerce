import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { TEAM, hostOf, teamHost, type Power, type Role, type TeamHost } from "./hosts";

export async function backend() {
  const jar = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      // Pages cannot set cookies; proxy.ts refreshes them before the page runs.
      setAll: list => { try { list.forEach(c => jar.set(c.name, c.value, c.options)); } catch {} }
    }
  });
}

// Not tied to the visitor's cookies. Used for the emailed code, which must not replace the session of the password.
export const apart = () => createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

export const currentTeam = async () => teamHost(await headers());

export async function origin() {
  const h = await headers(), host = hostOf(h);
  return `${h.get("x-forwarded-proto") ?? (/localhost(:\d+)?$/.test(host) ? "http" : "https")}://${host}`;
}

export type Access = { name: string; roles: Role[]; powers: Power[]; code_passed: boolean };

export async function access(): Promise<Access | null> {
  const { data, error } = await (await backend()).rpc("my_access");
  if (error && error.code !== "42501" && !error.message.includes("JWT")) throw new Error("The database did not answer.");
  return error ? null : data;
}

// Every page of the shop side starts with this one.
export async function needPerson(role?: "builder") {
  const me = await access();
  if (!me) redirect("/sign-in");
  return { me, allowed: !role || me.roles.includes(role) };
}

// Every team page starts with this one. The database makes the same check again on each request.
export async function needTeam(team: TeamHost) {
  const me = await access();
  if (!me) redirect("/sign-in");
  const { data: state, error } = await (await backend()).rpc("touch_team_session");
  if (error) throw new Error("The database did not answer.");
  if (state === "timed_out") redirect("/signed-out?why=time");
  const allowed = me.roles.includes(TEAM[team]);
  if (allowed && state === "needs_code") redirect("/code");
  return { me, allowed: allowed && state === "ok" };
}
