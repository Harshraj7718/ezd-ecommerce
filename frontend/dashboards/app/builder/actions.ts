"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { backend } from "@/lib/server";
import { FIELDS } from "@/lib/builder";
import { safeError } from "@/lib/report";
import { putDetails, type State } from "../actions";

const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function run<T = null>(name: string, args: object = {}): Promise<{ data?: T; error?: string }> {
  const { data, error } = await (await backend()).rpc(name, args);
  if (error) return { error: safeError(name, error) };
  revalidatePath("/builder", "layout");
  return { data };
}
const done = (r: { error?: string }, text = ""): State => r.error ? { error: r.error } : { done: text };

export async function apply(_: State, f: FormData): Promise<State> {
  const wrong = await putDetails(f, false);
  if (wrong) return { error: wrong };
  const r = await run("save_builder", { p_name: read(f, "name"), p_about: read(f, "about"), p_past_work: read(f, "past_work"), p_portfolio: read(f, "portfolio"), p_github: read(f, "github"), p_linkedin: read(f, "linkedin"), p_country: read(f, "country"), p_id_kind: read(f, "id_kind"), p_legal_name: read(f, "legal_name"), p_id_number: read(f, "id_number"), p_bank_name: read(f, "bank_name"), p_account: read(f, "account"), p_bank_code: read(f, "bank_code") });
  return done(r, "Saved.");
}
export const sendApplication = async (_: State, __: FormData) => done(await run("send_builder"));
export const appeal = async (_: State, f: FormData) => done(await run("send_appeal", { p_text: read(f, "text"), p_agent: read(f, "agent") ? Number(read(f, "agent")) : null }));
export const changeBank = async (_: State, f: FormData) => done(await run("change_bank", { p_bank_name: read(f, "bank_name"), p_account: read(f, "account"), p_bank_code: read(f, "bank_code") }), "Saved. An admin checks it before the next payout.");

export const savePortfolio = async (_: State, f: FormData) => done(await run("save_portfolio", { p_portfolio: read(f, "portfolio"), p_github: read(f, "github"), p_linkedin: read(f, "linkedin") }), "Saved.");

// Portfolio files also go straight from the browser to private storage. We hand out the place, then check it arrived.
export async function startWork(name: string): Promise<{ id?: string; url?: string; error?: string }> {
  const r = await run<string>("start_work_file", { p_name: String(name).slice(-120) });
  if (r.error) return { error: r.error };
  const db = await backend(), { data: me } = await db.rpc("my_builder"), { data } = await db.storage.from("builder-work").createSignedUploadUrl(`${me?.id}/${r.data}`);
  return data ? { id: r.data, url: data.signedUrl } : { error: "The file could not be sent. Please try again." };
}
export const finishWork = async (id: string): Promise<{ error?: string }> => { const r = await run("finish_work_file", { p_file: id }); return { error: r.error }; };
export async function dropWork(id: string): Promise<{ error?: string }> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return { error: "This file was not found." };
  const db = await backend(), { data: me } = await db.rpc("my_builder"); await db.storage.from("builder-work").remove([`${me?.id}/${id}`]);
  const r = await run("drop_work_file", { p_file: id }); return { error: r.error };
}

// The paper goes straight from the browser to private storage.
export async function startPaper(): Promise<{ url?: string; error?: string }> {
  const db = await backend(), { data: me } = await db.rpc("my_builder");
  const { data, error } = me ? await db.storage.from("builder-papers").createSignedUploadUrl(`${me.id}/identity`, { upsert: true }) : { data: null, error: true };
  return error || !data ? { error: "Save your details first, then add the paper." } : { url: data.signedUrl };
}

// One agent opens at once. Several stay in the list, ready to be filled in one by one.
export async function newAgents(_: State, f: FormData): Promise<State> {
  const r = await run<number[]>("new_agents", { p_names: f.getAll("name").map(n => String(n).slice(0, 200)) });
  if (r.error) return { error: r.error };
  if (r.data!.length === 1) redirect(`/builder/agents/${r.data![0]}`);
  return { done: `${r.data!.length} agents added. Open each one in the list to fill it in.` };
}
export async function saveAgent(_: State, f: FormData): Promise<State> {
  const agent = Number(read(f, "agent")), saved = await run("save_agent", { p_agent: agent, p_draft: Object.fromEntries(FIELDS.map(x => [x.key, read(f, x.key)])) });
  if (saved.error) return { error: saved.error };
  if (read(f, "then") === "preview") redirect(`/builder/agents/${agent}/preview`);
  if (read(f, "then") !== "send") return { done: "Saved." };
  const sent = await run("send_agent", { p_agent: agent });
  if (sent.error) return { error: `Saved, but not sent. ${sent.error}` };
  redirect("/builder");
}
export const takeBack = async (_: State, f: FormData) => done(await run("take_back_agent", { p_agent: Number(read(f, "agent")) }));
export const pauseAgent = async (_: State, f: FormData) => done(await run("pause_agent", { p_agent: Number(read(f, "agent")), p_pause: read(f, "pause") === "yes" }));
export async function deleteAgent(_: State, f: FormData): Promise<State> {
  const r = await run("delete_agent", { p_agent: Number(read(f, "agent")) });
  if (r.error) return { error: r.error };
  redirect("/builder");
}
