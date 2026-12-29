"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { backend } from "@/lib/server";
import { safeError } from "@/lib/report";
import type { State } from "../actions";

// The database decides who may do each of these.
const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const id = (f: FormData, k: string) => /^\d{1,15}$/.test(read(f, k)) ? Number(read(f, k)) : null;
async function run<T>(name: string, args: object): Promise<{ data?: T; error?: string }> {
  const { data, error } = await (await backend()).rpc(name, args);
  if (error) return { error: safeError(name, error, "Something went wrong. Check what you typed and try again.") };
  for (const team of ["/dev", "/admin", "/owner"]) revalidatePath(team, "layout");
  return { data };
}
const done = async (r: Promise<{ error?: string }>, text = ""): Promise<State> => { const { error } = await r; return error ? { error } : { done: text }; };

export async function saveProject(_: State, f: FormData): Promise<State> {
  const project = id(f, "project"), r = await run<number>("save_project", { p_name: read(f, "name"), p_about: read(f, "about"), p_lead: read(f, "lead") || null, ...(project && { p_project: project }) });
  if (r.error) return { error: r.error };
  if (project) return { done: "Saved." };
  if (id(f, "group")) await run("give_project", { p_project: r.data, p_group: id(f, "group") });
  redirect(`/projects/${r.data}`);
}
export const linkProject = async (_: State, f: FormData) => done(run("link_project", { p_project: id(f, "project"), p_repo: read(f, "repo"), p_live: read(f, "live") }), "Saved.");
export const moveProject = async (_: State, f: FormData) => done(run("move_project", { p_project: id(f, "project"), p_from: read(f, "from"), p_to: read(f, "to") }));

export const askProject = async (_: State, f: FormData) => done(run("ask_project", { p_project: id(f, "project") }));
export const approveProject = async (_: State, f: FormData) => done(run("decide_project", { p_project: id(f, "project"), p_yes: true }));
export const returnProject = async (_: State, f: FormData) => done(run("decide_project", { p_project: id(f, "project"), p_yes: false, p_text: read(f, "text") }));
export const giveProject = async (_: State, f: FormData) => done(run("give_project", { p_project: id(f, "project"), p_group: id(f, "group") }), "Saved.");
export const saveGroup = async (_: State, f: FormData) => done(run("save_group", { p_name: read(f, "name"), p_people: f.getAll("person").map(String), p_group: id(f, "group") }), "Saved.");
export const deleteGroup = async (_: State, f: FormData) => done(run("delete_group", { p_group: id(f, "group") }));

export const approveWork = async (_: State, f: FormData) => done(run("decide_work", { p_work: id(f, "work"), p_yes: true }));
export const returnWork = async (_: State, f: FormData) => done(run("decide_work", { p_work: id(f, "work"), p_yes: false, p_text: read(f, "text") }));
export async function raiseWork(_: State, f: FormData): Promise<State> {
  const type = read(f, "type"), r = await run<number>("raise_work", { p_type: type, p_kind: type === "error" ? read(f, "error_kind") : read(f, "kind"), p_title: read(f, "title"), p_details: read(f, "details"), p_project: id(f, "project"), p_assignee: read(f, "for") || null, p_urgent: f.has("urgent"), p_due: read(f, "due") || null, p_error: id(f, "error") });
  return r.error ? { error: r.error } : redirect(`/board/${r.data}`);
}
export const moveWork = async (_: State, f: FormData) => done(run("move_work", { p_work: id(f, "work"), p_from: read(f, "from"), p_to: read(f, "to") }));
export const changeWork = async (_: State, f: FormData) => done(run("change_work", { p_work: id(f, "work"), p_assignee: read(f, "for") || null, p_urgent: f.has("urgent"), p_due: read(f, "due") || null }), "Saved.");
export const commentWork = async (_: State, f: FormData) => done(run("comment_work", { p_work: id(f, "work"), p_text: read(f, "text") }));
export const reopenWork = async (_: State, f: FormData) => done(run("reopen_work", { p_work: id(f, "work"), p_why: read(f, "why") }));

// A screenshot goes straight from the browser to private storage.
export async function startProof(work: number, name: string): Promise<{ id?: string; url?: string; error?: string }> {
  const db = await backend(), r = await db.rpc("start_proof", { p_work: Number(work), p_name: String(name).slice(-120) });
  if (r.error) return { error: safeError("start_proof", r.error) };
  const { data } = await db.storage.from("work-proof").createSignedUploadUrl(`${Number(work)}/${r.data}`);
  return data ? { id: r.data, url: data.signedUrl } : { error: "The screenshot could not be sent. Please try again." };
}
export const closeWork = async (work: number, note: string, link: string, files: string[]) => done(run("close_work", { p_work: Number(work), p_note: String(note), p_link: String(link), p_files: files }));

export async function sayChat(room: string, text: string): Promise<State> {
  const db = await backend();
  // Writing counts as using the dashboard, so nobody is signed out in the middle of a talk.
  await db.rpc("touch_team_session");
  const { error } = await db.rpc("say_chat", { p_room: String(room), p_text: String(text) });
  return error ? { error: safeError("say_chat", error) } : {};
}
export const readNews = async (_: State, f: FormData) => done(run("read_team_notifications", { p_upto: id(f, "upto") }));
