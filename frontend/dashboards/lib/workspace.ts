import { ROLE_NAMES, type Role } from "./hosts";

// Words and shapes shared by the team's projects, tickets and chat. Safe for the browser: it asks the database nothing.
export type Who = { id: string; name: string };
export type ProjectStatus = "building" | "testing" | "live" | "completed" | "stopped";
type Group = { id: number; name: string };
// Core developers who work together. A project can be given to the whole group.
export type TeamGroup = Group & { people: Who[]; projects: Group[] };
export type Project = { id: number; name: string; about: string; status: ProjectStatus; order_id: number | null; is_platform: boolean; lead: Who | null; group: Group | null; asked_by: Who | null; asked_at: string | null; repo: string; live_url: string; live_at: string | null; completed_at: string | null; created_at: string; open: number; done: number; errors: string[] };
export type WorkState = "todo" | "doing" | "check" | "done";
export type WorkType = "build" | "error" | "custom";
export type Work = { id: number; type: WorkType; kind: string; title: string; project_id: number | null; project: string | null; urgent: boolean; due_on: string | null; state: WorkState; for: Who | null; by: Who | null; raised_at: string; sent_by: Who | null; sent_at: string | null; closed_by: Who | null; closed_at: string | null; approved_by: Who | null };
export type WorkPage = Work & { details: string; error: { page: string; message: string; count: number; last_at: string } | null; notes: { id: number; kind: "said" | "closed" | "opened" | "sent" | "approved" | "returned"; body: string; link: string; at: string; by: string | null; proofs: { id: string; name: string }[] }[] };
export type AppError = { id: number; source: "page" | "action" | "browser"; page: string; message: string; count: number; first_at: string; last_at: string; came_back: boolean; fixed_at: string | null; work: number | null };
export type Person = Who & { is_me: boolean; ready: boolean; employee_id: string | null; roles: Role[]; last_in: string | null; open: number; doing: number; done: number; groups: Group[]; projects: Group[] };
// The profile a core developer completes before starting work
export type Staff = { ready: boolean; name: string; email: string; employee_id: string | null; country: string | null; bank_name: string | null; bank_last: string | null; bank_code: string | null };
export type StaffRecord = { employee_id: string; email: string; country: string; joined: string; bank_name: string; bank_code: string; bank_account: string };
export type Room = { room: string; kind: "all" | "project" | "person"; name: string; unread: number };
export type Message = { id: number; body: string; at: string; by: string; mine: boolean };
export type TeamNews = { id: number; body: string; href: string; at: string; fresh: boolean; by: string | null };
export type Badges = { approvals: number; board: number; chat: number; notifications: number };

export const STATUS: Record<ProjectStatus, string> = { building: "Being built", testing: "Testing", live: "Live", completed: "Completed", stopped: "Stopped" };
export const STATES: [WorkState, string, string][] = [["todo", "To do", "Not started"], ["doing", "Doing", "Someone is on it"], ["check", "To approve", "Finished, waits for an admin"], ["done", "Done", "Approved and closed"]];
export const TYPES: Record<WorkType, string> = { build: "Build", error: "Error", custom: "Other" };
export const ERROR_KINDS = ["Does not open", "Wrong answer", "Stops halfway", "Slow", "Sign-in", "Payment", "Messages not sent", "Connection to another app", "Looks wrong"];
export const SOURCES = { page: "Page", action: "Button or form", browser: "Browser" };
export const PROOF_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

export const label = (w: { type: WorkType; kind: string }) => w.type === "build" ? "Build" : w.type === "error" ? `Error: ${w.kind.toLowerCase()}` : w.kind;
export const jobs = (roles: Role[]) => roles.map(r => ROLE_NAMES[r]).join(", ");
export const today = (plus = 0) => new Date(Date.now() + 5.5 * 36e5 + plus * 864e5).toISOString().slice(0, 10);
// Once the proof is sent, the date is kept
export const isLate = (w: Work) => !w.closed_at && !w.sent_at && !!w.due_on && w.due_on < today();
export const isSoon = (w: Work) => !w.closed_at && !w.sent_at && !!w.due_on && w.due_on <= today(2);
export const clock = (t: string) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
// "7 times in all": the same kinds once each, for one short line
export const kinds = (list: string[]) => [...new Set(list)].join(", ");
