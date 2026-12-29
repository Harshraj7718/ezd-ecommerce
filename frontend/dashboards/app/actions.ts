"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { access, apart, backend, currentTeam, origin } from "@/lib/server";
import { myPlace } from "@/lib/orders";
import type { Details } from "@/lib/details";
import { safeError } from "@/lib/report";
import { genderName } from "@/lib/identity";
import { LOGIN, ROLE_NAMES, loginPath, roleHost, safePath, type Role } from "@/lib/hosts";

export type State = { error?: string; done?: string; link?: string; ticket?: string; go?: string };
const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
// What they chose when they signed in. Read by myPlace in lib/orders.ts.
const setSide = async (side: "client" | "builder") => { (await cookies()).set("side", side, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 31536000 }); };
export async function beBuilder() { await setSide("builder"); redirect("/builder"); }
const home = async () => ((await currentTeam()) ? "/" : "/account");

// After sign-in a client or builder sees the website, with their account in its header. A new person makes a profile first.
// The website is not part of this app, so the browser opens it itself.
async function enter(f: FormData): Promise<State> {
  const next = safePath(f.get("next"));
  if (next === "/order/") { await setSide("client"); return { go: next }; }
  if (next || await currentTeam()) redirect(next || "/");
  const side = read(f, "as") === "builder" ? "builder" : "client", place = await myPlace(side);
  await setSide(side);
  if (!place.ready) redirect(place.page);
  return { go: "/" };
}

const say = (name: string, e: { code?: string; message: string }): State => ({ error: safeError(name, e) });
const authError = (e: { code?: string; status?: number }, other: string): State => ({
  error: e.status === 429 ? "Too many tries. Please wait a few minutes." : e.code === "weak_password" ? "Use at least 10 characters, with a letter and a number."
    : e.code === "same_password" ? "Choose a password you have not used here before." : other });

export async function signIn(_: State, f: FormData): Promise<State> {
  const { error } = await (await backend()).auth.signInWithPassword({ email: read(f, "email"), password: String(f.get("password") ?? "") });
  if (error?.code === "user_banned") return { error: "This account is blocked. Write to us if you think this is a mistake." };
  if (error) return error.code === "email_not_confirmed" ? { error: "Open the email we sent you and confirm your address first." } : authError(error, "The email or password is wrong.");
  return enter(f);
}

export async function signUp(_: State, f: FormData): Promise<State> {
  const name = read(f, "name"), next = safePath(f.get("next"));
  if (!name || name.length > 80) return { error: "Enter your name." };
  const about = { country: read(f, "country"), gender: read(f, "gender"), age: read(f, "age") };
  if (!/^[A-Z]{2}$/.test(about.country)) return { error: "Choose your country." };
  if (!genderName(about.gender)) return { error: "Choose your gender, or \"Prefer not to say\"." };
  if (!/^\d{1,3}$/.test(about.age) || +about.age < 18 || +about.age > 100) return { error: "Enter your age. You must be 18 or older." };
  // Always opens a plain client account. A team role comes only from accepting an invite.
  const { data, error } = await (await backend()).auth.signUp({ email: read(f, "email"), password: String(f.get("password") ?? ""),
    options: { data: { full_name: name, about }, emailRedirectTo: `${await origin()}/auth/confirm?next=${next || (read(f, "as") === "builder" ? "/builder" : await home())}` } });
  if (error?.code === "user_already_exists") return { error: "This email already has an account. Sign in instead." };
  if (error) return authError(error, "Check your email address and try again.");
  // Signed in already means the email check is off, which is only so on your own computer.
  if (data.session) return enter(f);
  redirect("/check-email");
}

export async function forgot(_: State, f: FormData): Promise<State> {
  const { error } = await (await backend()).auth.resetPasswordForEmail(read(f, "email"), { redirectTo: `${await origin()}/auth/confirm?next=/new-password` });
  if (error?.status === 429) return authError(error, "");
  return { done: "If this address has an account, an email is on its way." };
}

export async function newPassword(_: State, f: FormData): Promise<State> {
  const db = await backend(), { error } = await db.auth.updateUser({ password: String(f.get("password") ?? "") });
  if (error) return authError(error, "This link has expired. Ask for a new one.");
  await db.auth.signOut({ scope: "others" });
  // The link in the email does not open a team dashboard. That takes the new password and then a code.
  if (await currentTeam() && !(await access())?.code_passed) { await db.auth.signOut({ scope: "local" }); redirect("/sign-in?why=saved"); }
  redirect(await home());
}

// The second check for the team: a code by email. The ticket ties the code to this sign-in. See 20270103090000_email_code.sql.
export async function sendCode(last: State): Promise<State> {
  const db = await backend(), { data: { user } } = await db.auth.getUser();
  if (!user?.email) redirect("/sign-in");
  const { error } = await apart().auth.signInWithOtp({ email: user.email, options: { shouldCreateUser: false } });
  if (error) return { ...last, done: undefined, error: error.status === 429 ? "Wait one minute, then ask for a new code." : "We could not send the email. Please try again in a few minutes." };
  const { data, error: no } = await db.rpc("start_email_check");
  return no ? say("start_email_check", no) : { ticket: data, done: `We sent a code to ${user.email}. Look in the spam folder too.` };
}

export async function checkCode(_: State, f: FormData): Promise<State> {
  const code = read(f, "code").replace(/\s/g, "");
  if (!/^\d{8}$/.test(code)) return { error: "Enter the 8 numbers from the email." };
  const { data: { user } } = await (await backend()).auth.getUser();
  if (!user?.email) redirect("/sign-in");
  const once = apart(), { error } = await once.auth.verifyOtp({ email: user.email, token: code, type: "email" });
  if (error) return authError(error, "That code did not work. Use the newest email.");
  const { error: no } = await once.rpc("finish_email_check", { p_ticket: read(f, "ticket") });
  await once.auth.signOut({ scope: "local" });
  if (no) return say("finish_email_check", no);
  redirect(safePath(f.get("next")) || await home());
}

// Saves country, gender and age. The seller and developer forms save the country themselves, so there it is left out.
export async function putDetails(f: FormData, country = true): Promise<string | undefined> {
  const { error } = await (await backend()).rpc("save_details", { p_gender: read(f, "gender"), p_age: /^\d{1,3}$/.test(read(f, "age")) ? Number(read(f, "age")) : null, ...(country && f.has("country") && { p_country: read(f, "country") }) });
  return error ? safeError("save_details", error) : undefined;
}
export async function saveDetails(_: State, f: FormData): Promise<State> {
  const error = await putDetails(f);
  if (error) return { error };
  revalidatePath("/", "layout");
  return { done: "Saved." };
}
export async function setAvatar(_: State, f: FormData): Promise<State> {
  const { error } = await (await backend()).rpc("set_avatar", { p_avatar: Number(read(f, "avatar")) || null });
  if (error) return { error: safeError("set_avatar", error) };
  revalidatePath("/", "layout");
  return { done: "Saved." };
}
export async function signOut() {
  await (await backend()).auth.signOut({ scope: "local" });
  const team = await currentTeam();
  redirect(team ? LOGIN[team] : "/sign-in?why=out");
}

export async function acceptInvite(_: State, f: FormData): Promise<State> {
  const { data, error } = await (await backend()).rpc("accept_invite", { p_token: read(f, "token") });
  if (error) return say("accept_invite", error);
  if (data === "builder") await beBuilder();
  redirect("/");
}

export async function createInvite(_: State, f: FormData): Promise<State> {
  const role = read(f, "role") as Role, email = read(f, "email");
  if (!(role in ROLE_NAMES)) return { error: "Choose a role." };
  const { data, error } = await (await backend()).rpc("create_invite", { p_email: email, p_role: role, ...(role === "admin" && { p_powers: f.getAll("power").map(String) }) });
  if (error) return say("create_invite", error);
  revalidatePath("/owner", "layout");
  return { done: `Send this link to ${email}. It works once, for 24 hours. We cannot show it again.`, link: `${await roleOrigin(role)}/invite/${data}` };
}

const roleOrigin = async (role: Role) => { const [scheme, here] = (await origin()).split("://"); return `${scheme}://${roleHost(role, here)}`; };
// Opens an account for an admin or a core developer. link is the address where they sign in.
export async function createLogin(_: State, f: FormData): Promise<State> {
  const role = read(f, "role") as Role;
  const { error } = await (await backend()).rpc("create_login", { p_name: read(f, "name"), p_email: read(f, "email"), p_role: role, p_password: String(f.get("password") ?? ""), ...(role === "admin" && { p_powers: f.getAll("power").map(String) }) });
  if (error) return say("create_login", error);
  revalidatePath("/owner", "layout");
  return { link: (await roleOrigin(role)) + loginPath(role) };
}
async function teamJob(name: string, args: object, done = ""): Promise<State> {
  const { error } = await (await backend()).rpc(name, args);
  if (error) return say(name, error);
  revalidatePath("/owner", "layout");
  return { done };
}
export const cancelInvite = async (_: State, f: FormData) => teamJob("cancel_invite", { p_id: read(f, "id") });
export const removeRole = async (_: State, f: FormData) => teamJob("remove_role", { p_user: read(f, "user"), p_role: read(f, "role") });
export const setPowers = async (_: State, f: FormData) => teamJob("set_powers", { p_user: read(f, "user"), p_powers: f.getAll("power").map(String) }, "Saved.");
export const sendStrike = async (_: State, f: FormData) => teamJob("send_strike", { p_user: read(f, "user"), p_reason: read(f, "reason") }, "Sent.");
export const takeBackStrike = async (_: State, f: FormData) => teamJob("take_back_strike", { p_strike: Number(read(f, "strike")) });
export const setTeamPassword = async (_: State, f: FormData) => teamJob("set_team_password", { p_user: read(f, "user"), p_password: String(f.get("password") ?? "") }, "Saved. They are signed out everywhere. Give them the new password.");
const whole = (f: FormData, k: string) => { const v = read(f, k).replace(/[,₹%\s]/g, ""); return /^\d{1,9}$/.test(v) ? Number(v) : null; };
export const setMoneyRules = async (_: State, f: FormData) => teamJob("set_money_rules", { p_commission: whole(f, "commission"), p_refund_limit: whole(f, "refund_limit"), p_payout_days: whole(f, "payout_days") }, "Saved.");
export const setSwitch = async (_: State, f: FormData) => teamJob("set_switch", { p_key: read(f, "key"), p_on: read(f, "on") === "yes" });
export const setContact = async (_: State, f: FormData) => teamJob("set_contact", { p_email: read(f, "email"), p_phone: read(f, "phone"), p_address: read(f, "address") }, "Saved.");
export const setNotice = async (_: State, f: FormData) => teamJob("set_notice", { p_text: read(f, "text") }, read(f, "text") ? "The notice is showing." : "No notice is showing.");
export const decideAppeal = async (_: State, f: FormData) => { const yes = read(f, "yes"); return yes === "yes" || yes === "no" ? teamJob("decide_appeal", { p_appeal: Number(read(f, "appeal")), p_yes: yes === "yes", p_text: read(f, "text") }) : { error: "Choose an answer." }; };

// Searching, blocking and unblocking in one, so the list on the screen is always the newest. The search never goes into the address.
export type Person = { id: string; name: string; email: string; since: string; is_me: boolean; roles: Role[]; business: string | null; details: Details; block: { reason: string; by: string | null; at: string } | null };
export type Found = { text: string; list?: Person[]; error?: string; done?: string };
export async function people(last: Found, f: FormData): Promise<Found> {
  const db = await backend(), user = read(f, "user"), text = user ? last.text : read(f, "text"); let done = "";
  if (user) {
    const block = read(f, "do") === "block", { error } = await db.rpc(block ? "block_person" : "unblock_person", block ? { p_user: user, p_reason: read(f, "reason") } : { p_user: user });
    if (error) return { ...last, done: undefined, error: say(block ? "block_person" : "unblock_person", error).error };
    revalidatePath("/owner", "layout"); done = block ? "Blocked. They are signed out everywhere." : "Unblocked. They can sign in again.";
    if (!text) return { text: "", done };
  }
  const { data, error } = await db.rpc("find_people", { p_text: text });
  return error ? { text, error: say("find_people", error).error } : { text, list: data, done };
}
export const signOutPerson = async (_: State, f: FormData) => teamJob("sign_out_person", { p_user: read(f, "user") });
