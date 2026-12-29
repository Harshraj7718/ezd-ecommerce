"use client";
import { GenderAge, useCountry } from "../about";
import type { Details } from "@/lib/details";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BUSINESS, GROUPS, type MyAgent, type MyBuilder, type WorkFile } from "@/lib/builder";
import { bankCode, papers, type Countries } from "@/lib/identity";
import { useForm } from "../forms";
import { dropWork, finishWork, newAgents, saveAgent, startPaper, startWork } from "./actions";

// The fields of an agent. A seller fills them in for review, an admin for one of our own.
export const AgentFields = ({ draft, comments = {} }: { draft: MyAgent["draft"]; comments?: MyAgent["comments"] }) => <>
    {GROUPS.map(g => <fieldset key={g.title}><legend>{g.title}</legend>{g.fields.map(f => { const note = comments[f.key], common = { name: f.key, defaultValue: draft[f.key] ?? "", "aria-describedby": note ? `n-${f.key}` : undefined };
      return <label className="field" key={f.key}><span>{f.label}</span>{note && <span className="said" id={`n-${f.key}`}>Admin: {note}</span>}
        {f.key === "business" ? <select {...common}><option value="">Choose one</option>{Object.entries(BUSINESS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          : f.rows ? <textarea {...common} rows={f.rows} maxLength={f.max} /> : <input {...common} inputMode={f.max ? undefined : "numeric"} type={f.key === "demo" ? "url" : "text"} maxLength={f.max ?? 12} autoComplete="off" />}
        {f.hint && <small>{f.hint}</small>}</label>; })}</fieldset>)}</>;

export function AgentForm({ a }: { a: MyAgent }) {
  const { state, busy, props } = useForm(saveAgent, undefined, true), dirty = useRef(false);
  useEffect(() => { const ask = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); }; addEventListener("beforeunload", ask); return () => removeEventListener("beforeunload", ask); }, []);
  useEffect(() => { if (state.done) dirty.current = false; }, [state]);
  return <form {...props} className="form" onChange={() => { dirty.current = true; }} noValidate><input type="hidden" name="agent" value={a.id} />
    <AgentFields draft={a.draft} comments={a.comments} />
    <div className="bar">{state.error && <p className="wrong" role="alert">{state.error}</p>}{state.done && <p className="good" role="status">{state.done}</p>}
      <button className="btn main" name="then" value="send" disabled={busy}>Send for approval</button><button className="btn" name="then" value="preview" disabled={busy}>Save and preview</button><button className="btn" name="then" value="" disabled={busy}>{busy ? "Please wait" : "Save"}</button></div></form>;
}

const TYPES: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
export function PaperButton({ has }: { has: boolean }) {
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({}), router = useRouter();
  async function send(f: File) {
    const type = TYPES[f.name.split(".").pop()!.toLowerCase()];
    if (!type) return setState({ error: "Choose a PDF, JPG or PNG." });
    if (!f.size || f.size > 5 * 1024 * 1024) return setState({ error: "Choose a file under 5 MB." });
    setState({ busy: true });
    try {
      const start = await startPaper(); if (!start.url) return setState({ error: start.error });
      const sent = await fetch(start.url, { method: "PUT", headers: { "Content-Type": type, "x-upsert": "true" }, body: f });
      setState(sent.ok ? {} : { error: "The file could not be sent. Please try again." }); if (sent.ok) router.refresh();
    } catch { setState({ error: "The connection dropped. Please try again." }); }
  }
  return <span className="file"><label className="btn" aria-disabled={state.busy}>{state.busy ? "Sending" : has ? "Replace the file" : "Choose file"}<input type="file" aria-label="Identity paper" disabled={state.busy} accept=".pdf,.jpg,.jpeg,.png" onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) send(f); }} /></label>
    {state.error && <span className="wrong" role="alert">{state.error}</span>}</span>;
}

export const BankFields = ({ b, country, fresh }: { b: Pick<MyBuilder, "country" | "bank_name" | "bank_last" | "bank_code">; country: string; fresh?: boolean }) => <><label className="field"><span>Name on the bank account</span><input name="bank_name" defaultValue={b.bank_name} maxLength={80} autoComplete="off" required /></label>
  <label className="field"><span>{country === "IN" ? "Account number" : "Account number or IBAN"}</span><input name="account" inputMode={country === "IN" ? "numeric" : "text"} maxLength={42} autoComplete="off" required={fresh || !b.bank_last} />{b.bank_last && <small>Saved number ends in {b.bank_last}.{!fresh && " Leave this empty to keep it."}</small>}</label>
  <label className="field"><span>{bankCode(country)}</span><input name="bank_code" defaultValue={country === (b.country ?? "IN") ? b.bank_code : ""} key={bankCode(country)} maxLength={14} autoComplete="off" required />{country !== "IN" && <small>Also called BIC. Your bank shows it in the app or on a statement.</small>}</label></>;

// The country decides which papers and which bank details we ask for.
export function WhoFields({ b, countries, d, here }: { b: MyBuilder; countries: Countries; d: Details; here: string }) {
  const { country, field } = useCountry(b.country ?? d.country, here, countries), kinds = country ? papers(country) : [], [kind, setKind] = useState(b.id_kind ?? ""), chosen = kinds.find(k => k[0] === kind) ?? kinds[0];
  return <><fieldset><legend>Who you are</legend>{field}<GenderAge d={d} />
      {chosen && <>{kinds.length > 1 ? <label className="field"><span>Identity paper</span><select name="id_kind" value={chosen[0]} onChange={e => setKind(e.target.value)}>{kinds.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label> : <input type="hidden" name="id_kind" value={chosen[0]} />}
        <label className="field"><span>Full name as on this paper: {chosen[1]}</span><input name="legal_name" defaultValue={b.legal_name} maxLength={80} autoComplete="off" required /></label>
        <label className="field"><span>{country === "IN" ? "PAN" : "Number on this paper"}</span><input name="id_number" defaultValue={b.id_number} maxLength={40} autoComplete="off" required />{country === "US" && <small>Never send your Social Security number.</small>}</label></>}</fieldset>
    {chosen && <fieldset><legend>Where we pay you</legend><BankFields b={b} country={country} /></fieldset>}</>;
}

const LIMIT = 10, size = (n: number) => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
export function WorkFields({ b }: { b: MyBuilder }) {
  return <><WorkFiles files={b.files} /><label className="field"><span>Website link</span><input name="portfolio" inputMode="url" defaultValue={b.portfolio} maxLength={300} placeholder="https://" autoComplete="url" /><small>Your website or portfolio page. Add this, a file, or both.</small></label>
    <label className="field"><span>LinkedIn link (optional)</span><input name="linkedin" inputMode="url" defaultValue={b.linkedin} maxLength={400} placeholder="https://linkedin.com/in/" autoComplete="off" /></label>
    <label className="field"><span>GitHub link (optional)</span><input name="github" inputMode="url" defaultValue={b.github} maxLength={300} placeholder="https://github.com/" autoComplete="off" /><small>A public repo or your GitHub profile.</small></label></>;
}

// Files are sent as soon as they are chosen, so they do not wait for the form to be saved.
function WorkFiles({ files }: { files: WorkFile[] }) {
  const [busy, setBusy] = useState(""), [error, setError] = useState(""), router = useRouter();
  async function send(list: File[]) {
    setError("");
    try {
      for (const f of list) {
        if (!f.size || f.size > 10 * 1024 * 1024) { setError(`${f.name} ${f.size ? "is over 10 MB" : "is empty"}, so it was not sent.`); continue; }
        setBusy(`Sending ${f.name}`);
        const start = await startWork(f.name); if (!start.url) { setError(start.error!); break; }
        const sent = await fetch(start.url, { method: "PUT", headers: { "Content-Type": f.type || "application/octet-stream" }, body: f }), end = sent.ok ? await finishWork(start.id!) : { error: `${f.name} could not be sent. Please try again.` };
        if (end.error) { setError(end.error); break; }
      }
    } catch { setError("The connection dropped. Please try again."); }
    setBusy(""); router.refresh();
  }
  async function drop(f: WorkFile) { if (!confirm(`Remove ${f.name}?`)) return; setBusy(`Removing ${f.name}`); const r = await dropWork(f.id).catch(() => ({ error: "The connection dropped. Please try again." })); setError(r.error ?? ""); setBusy(""); router.refresh(); }
  return <div className="field"><span>Portfolio files</span><small>Photos, PDFs, videos, ZIP files or any other file except programs. Up to {LIMIT} files, 10 MB each. Only our admins can open them.</small>
    {files.length > 0 && <ul className="rows work">{files.map(f => <li key={f.id}><span>{f.name}<small>{size(f.size)}</small></span><button type="button" className="btn" disabled={!!busy} onClick={() => drop(f)} aria-label={`Remove ${f.name}`}>Remove</button></li>)}</ul>}
    <span className="file">{files.length < LIMIT && <label className="btn" aria-disabled={!!busy}>{busy ? "Please wait" : files.length ? "Add more files" : "Upload files"}<input type="file" multiple aria-label="Portfolio files" disabled={!!busy} onChange={e => { const l = [...e.target.files ?? []]; e.target.value = ""; if (l.length) send(l); }} /></label>}
      <span role="status" className="mute">{busy}</span>{error && <span className="wrong" role="alert">{error}</span>}</span></div>;
}

// Several agents can be added in one go, each with a name. The rest is filled in on the page of the agent.
export function AddAgents({ left }: { left: number }) {
  const { state, busy, props } = useForm(newAgents), [rows, setRows] = useState([0]), last = useRef<HTMLInputElement>(null), max = Math.max(left, 1);
  useEffect(() => { if (state.done) setRows([rows[rows.length - 1] + 1]); }, [state]);
  if (left < 1) return <p className="empty">You have 10 agents that are not live yet. Finish or delete one, then you can add more.</p>;
  return <form {...props} className="add-agents">{rows.map((id, i) => <div key={id}><label className="field"><span className={i ? "gone" : ""}>{i ? `Name of agent ${i + 1}` : "Name"}</span><input ref={i === rows.length - 1 ? last : undefined} name="name" maxLength={60} placeholder={i ? "Name of the next agent" : "For example Night Desk"} autoComplete="off" required autoFocus={i > 0} /></label>
      {rows.length > 1 && <button type="button" className="btn" onClick={() => setRows(rows.filter(x => x !== id))} aria-label={`Remove row ${i + 1}`}>Remove</button>}</div>)}
    {state.error && <p className="wrong" role="alert">{state.error}</p>}{state.done && <p className="good" role="status">{state.done}</p>}
    <div className="acts"><button className="btn main" disabled={busy}>{busy ? "Please wait" : rows.length > 1 ? `Add ${rows.length} agents` : "Add agent"}</button>{rows.length < max && <button type="button" className="btn" onClick={() => setRows([...rows, rows[rows.length - 1] + 1])}>Add another row</button>}</div></form>;
}
