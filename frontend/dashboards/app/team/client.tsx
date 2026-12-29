"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Form } from "../forms";
import { closeWork, moveWork, raiseWork, sayChat, startProof } from "./actions";
import { ERROR_KINDS, PROOF_TYPES, type Message, type Person, type Project, type WorkState, type WorkType } from "@/lib/workspace";

export type Card = { id: number; state: WorkState; body: ReactNode };
// Drag a card to another column, or open it and move it there. Proof comes first, so dropping on To approve or Done opens the ticket.
export function Columns({ list, columns }: { list: Card[]; columns: { state: WorkState; name: string; text: string; count: number }[] }) {
  const [state, run, busy] = useActionState(moveWork, {}), [over, setOver] = useState<string | null>(null), held = useRef<Card | null>(null);
  function drop(e: DragEvent, to: WorkState) {
    e.preventDefault(); setOver(null); const c = held.current; held.current = null;
    if (!c || c.state === to || c.state === "done" || busy) return;
    if (to === "done" || to === "check") return location.assign(`/board/${c.id}#close`);
    const f = new FormData(); f.set("work", String(c.id)); f.set("from", c.state); f.set("to", to); startTransition(() => run(f));
  }
  return <>{state.error && <p className="wrong" role="alert">{state.error}</p>}<div className="columns" aria-busy={busy}>{columns.map(c => <section key={c.state} className={over === c.state ? "over" : undefined} onDragOver={e => { if (held.current) { e.preventDefault(); setOver(c.state); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }} onDrop={e => drop(e, c.state)}>
    <h2>{c.name} <span className="mute">{c.count}</span></h2><ul>{list.filter(x => x.state === c.state).map(x => <li key={x.id} draggable={x.state !== "done"} onDragStart={() => { held.current = x; }} onDragEnd={() => { held.current = null; setOver(null); }}>{x.body}</li>)}</ul>{!c.count && <p className="mute">{c.text}</p>}</section>)}</div></>;
}

type Pick = { type: WorkType; project: string; person: string; title: string; details: string; error?: string };
export function RaiseForm({ projects, people, pick, from }: { projects: Pick2<Project>[]; people: Pick2<Person>[]; pick: Pick; from: string }) {
  const [type, setType] = useState(pick.type);
  return <Form action={raiseWork} button="Raise the ticket" className="form short" keep>
    {pick.error ? <><input type="hidden" name="type" value="error" /><input type="hidden" name="error" value={pick.error} /></> : <fieldset className="pick"><legend>What is it?</legend>{([["build", "Build something", "A part of a project to develop"], ["error", "Fix an error", "Something is not working"], ["custom", "Something else", "You name the type yourself"]] as [WorkType, string, string][]).map(([k, name, text]) => <label key={k}><input type="radio" name="type" value={k} checked={type === k} onChange={() => setType(k)} /><span><b>{name}</b><small>{text}</small></span></label>)}</fieldset>}
    {type === "error" && <label className="field"><span>What kind of error?</span><select name="error_kind" defaultValue={pick.error ? "Does not open" : ""} required><option value="" disabled>Choose one</option>{ERROR_KINDS.map(k => <option key={k}>{k}</option>)}</select></label>}
    {type === "custom" && <label className="field"><span>Type of ticket</span><input name="kind" maxLength={40} required placeholder="For example: meeting, design, access" /></label>}
    {!pick.error && <label className="field"><span>Project{type === "custom" && ", if it is about one"}</span><select name="project" defaultValue={pick.project} required={type !== "custom"}><option value="">{type === "custom" ? "No project" : "Choose the project"}</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
    <label className="field"><span>Short title</span><input name="title" maxLength={140} required defaultValue={pick.title} /></label>
    <label className="field"><span>Details</span><textarea name="details" rows={5} maxLength={4000} defaultValue={pick.details} /><small>{type === "error" ? "What happened, and how can someone see it again?" : "What should be ready when this is done?"}</small></label>
    <div className="pair"><label className="field"><span>Who does it?</span><select name="for" defaultValue={pick.person}><option value="">Nobody yet</option>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="field"><span>Due date, if there is one</span><input type="date" name="due" min={from} /></label></div>
    <label className="tick"><input type="checkbox" name="urgent" /><span>This is urgent</span></label></Form>;
}
type Pick2<T extends { id: unknown; name: string }> = { [K in "id" | "name"]: T[K] };

export function CloseForm({ work, lead }: { work: number; lead: boolean }) {
  const [files, setFiles] = useState<File[]>([]), [state, setState] = useState<{ busy?: string; error?: string }>({}), router = useRouter();
  const add = (list: FileList | null) => {
    const all = [...files, ...(list ?? [])], bad = all.find(f => !PROOF_TYPES[f.name.split(".").pop()!.toLowerCase()] || !f.size || f.size > 5 * 1024 * 1024);
    if (bad) return setState({ error: `${bad.name} cannot be used. Choose a PNG, JPG or WebP picture up to 5 MB.` });
    if (all.length > 5) return setState({ error: "You can add up to 5 screenshots." });
    setState({}); setFiles(all);
  };
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    if (!files.length) return setState({ error: "Add a screenshot as proof to close this ticket." });
    try {
      const ids: string[] = [];
      for (const [i, x] of files.entries()) {
        setState({ busy: `Sending screenshot ${i + 1} of ${files.length}` });
        const start = await startProof(work, x.name); if (!start.url) return setState({ error: start.error });
        const sent = await fetch(start.url, { method: "PUT", headers: { "Content-Type": PROOF_TYPES[x.name.split(".").pop()!.toLowerCase()] }, body: x });
        if (!sent.ok) return setState({ error: "The screenshot could not be sent. Please try again." });
        ids.push(start.id!);
      }
      setState({ busy: lead ? "Closing" : "Sending" }); const r = await closeWork(work, String(f.get("note")), String(f.get("link")), ids);
      setState({ error: r.error }); if (!r.error) router.refresh();
    } catch { setState({ error: "The connection dropped. Please try again." }); }
  }
  return <form onSubmit={send}><label className="field"><span>What was done?</span><textarea name="note" rows={3} maxLength={2000} required /></label>
    <div className="field"><span>Screenshot as proof</span><span className="file"><label className="btn">{files.length ? "Add another" : "Choose a screenshot"}<input type="file" multiple accept={Object.keys(PROOF_TYPES).map(x => "." + x).join()} aria-label="Screenshot as proof" onChange={e => { add(e.target.files); e.target.value = ""; }} /></label></span>
      {files.length > 0 && <ul className="mini">{files.map((x, i) => <li key={i}>{x.name} <button type="button" className="link-btn" aria-label={`Remove ${x.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>Remove</button></li>)}</ul>}</div>
    <label className="field"><span>GitHub link of the change, if there is one</span><input name="link" maxLength={300} inputMode="url" placeholder="https://github.com/name/repo/pull/1" /></label>
    {state.error && <p className="wrong" role="alert">{state.error}</p>}<button className="btn main wide" disabled={!!state.busy}>{state.busy ?? (lead ? "Close the ticket" : "Send for approval")}</button></form>;
}

type Line = Message & { when: string };
// Links in a message open in a new tab
const Text = ({ children }: { children: string }) => <>{children.split(/(https:\/\/[^\s<>"]+)/).map((x, i) => i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer">{x}</a> : x)}</>;
// Looks for new messages every few seconds, only while this tab is in front.
export function Chat({ room, name, first }: { room: string; name: string; first: Line[] }) {
  const [list, setList] = useState(first), [state, setState] = useState<{ busy?: boolean; error?: string; lost?: boolean }>({}), box = useRef<HTMLUListElement>(null), form = useRef<HTMLFormElement>(null), last = useRef(first.at(-1)?.id ?? 0), asking = useRef(false);
  async function look() {
    if (asking.current || document.visibilityState !== "visible") return; asking.current = true;
    try {
      const r = await fetch(`/api/team/chat?room=${room}&after=${last.current}`);
      if (r.status === 401) return setState(s => ({ ...s, lost: true }));
      if (r.ok) { const more: Line[] = await r.json(); if (more.length) { last.current = more.at(-1)!.id; setList(l => [...l, ...more]); } }
    } catch {} finally { asking.current = false; }
  }
  useEffect(() => { if (state.lost) return; const t = setInterval(look, 4000); document.addEventListener("visibilitychange", look); return () => { clearInterval(t); document.removeEventListener("visibilitychange", look); }; }, [state.lost]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [list.length]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const text = String(new FormData(e.currentTarget).get("text")).trim(); if (!text || state.busy) return;
    setState({ busy: true });
    try { const r = await sayChat(room, text); setState({ error: r.error }); if (!r.error) { form.current?.reset(); await look(); } } catch { setState({ error: "The connection dropped. Please try again." }); }
  }
  return <div className="chat"><ul className="talk" ref={box} tabIndex={0} aria-label={`Messages in ${name}`} aria-live="polite">{list.length ? list.map(m => <li key={m.id} className={m.mine ? "me" : ""}><p><Text>{m.body}</Text></p><small>{m.mine ? "You" : m.by}, {m.when}</small></li>) : <li className="mute">No messages yet. Write the first one.</li>}</ul>
    {state.lost ? <p className="wrong" role="alert">You were signed out. Reload the page to sign in again.</p> : <form ref={form} onSubmit={send} className="say"><textarea name="text" rows={2} maxLength={2000} required aria-label={`Message to ${name}`} placeholder={`Message to ${name}`} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit(); } }} /><button className="btn main" disabled={state.busy}>Send</button>
      {state.error && <p className="wrong" role="alert">{state.error}</p>}</form>}</div>;
}
