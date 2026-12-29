"use client";
import { useState } from "react";
import { useForm } from "../forms";
import { CHECKS, FIELDS, show, type Content } from "@/lib/builder";
import { decideAgent, decideBuilder } from "./actions";

// Approve opens only when every line is ticked and no comment is written. The database checks the same.
export function CheckAgent({ id, version, draft, live }: { id: number; version: number; draft: Content; live: Content | null }) {
  const { state, busy, props } = useForm(decideAgent), [ticks, setTicks] = useState<string[]>([]), [notes, setNotes] = useState<Record<string, string>>({}), [text, setText] = useState("");
  const said = Object.values(notes).some(n => n.trim()), left = CHECKS.length - ticks.length;
  return <form {...props}><input type="hidden" name="agent" value={id} /><input type="hidden" name="version" value={version} />
    <ul className="fields">{FIELDS.map(f => <li key={f.key}><b>{f.label}</b><p>{live && live[f.key] !== draft[f.key] && <del>{show(f.key, live[f.key])}</del>}{f.key === "demo" ? <a href={draft.demo} target="_blank" rel="noopener noreferrer nofollow">{draft.demo}</a> : show(f.key, draft[f.key])}</p>
      <textarea name={`c-${f.key}`} rows={1} maxLength={300} aria-label={`Comment on ${f.label}`} placeholder="Comment" onChange={e => setNotes({ ...notes, [f.key]: e.target.value })} /></li>)}</ul>
    <section><h2>Checklist</h2><div className="ticks">{CHECKS.map(([k, label]) => <label key={k}><input type="checkbox" name="check" value={k} onChange={e => setTicks(e.target.checked ? [...ticks, k] : ticks.filter(t => t !== k))} /><span>{label}</span></label>)}</div>
      <label className="field short"><span>Note for the seller</span><textarea name="text" rows={2} maxLength={500} onChange={e => setText(e.target.value)} /><small>Needed when you say no. Optional when you left comments above.</small></label></section>
    {state.error && <p className="wrong" role="alert">{state.error}</p>}
    <div className="acts"><button className="btn main" name="decision" value="approve" disabled={busy || left > 0 || said}>{live ? "Approve update" : "Approve and put on sale"}</button><button className="btn" name="decision" value="changes" disabled={busy || !(said || text.trim())}>Send back for changes</button>{!live && <button className="btn" name="decision" value="reject" disabled={busy || !text.trim()} onClick={e => { if (!confirm("Do not accept this agent? The seller cannot send it again.")) e.preventDefault(); }}>Do not accept</button>}</div>
    <p className="sub">{said ? "You wrote comments, so this goes back to the seller." : left ? `${left} ${left === 1 ? "line" : "lines"} left to tick before you can approve.` : "Every line is ticked."}</p></form>;
}

export function CheckBuilder({ user, ready }: { user: string; ready: boolean }) {
  const { state, busy, props } = useForm(decideBuilder), [text, setText] = useState(""), [seen, setSeen] = useState(false);
  return <form {...props}><input type="hidden" name="user" value={user} /><label className="tick"><input type="checkbox" onChange={e => setSeen(e.target.checked)} /><span>I opened the paper, and the name and PAN match</span></label>
    <label className="field short"><span>Note for the seller</span><textarea name="text" rows={2} maxLength={500} onChange={e => setText(e.target.value)} /><small>Needed when you ask for changes or say no.</small></label>{state.error && <p className="wrong" role="alert">{state.error}</p>}
    <div className="acts"><button className="btn main" name="decision" value="approve" disabled={busy || !ready || !seen}>Approve seller</button><button className="btn" name="decision" value="changes" disabled={busy || !text.trim()}>Ask for changes</button><button className="btn" name="decision" value="reject" disabled={busy || !text.trim()} onClick={e => { if (!confirm("Do not accept this seller? They cannot apply again.")) e.preventDefault(); }}>Do not accept</button></div></form>;
}
