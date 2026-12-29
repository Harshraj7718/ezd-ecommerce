"use client";
import { useActionState, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { State } from "../actions";
import { FILE_TYPES } from "@/lib/files";
import { finishFile, startFile } from "./actions";

type Action = (s: State, f: FormData) => Promise<State>;

// Clears itself after sending, so the same message is not sent twice.
export function Write({ action, id, name, label }: { action: Action; id: number; name: string; label: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [state, run, busy] = useActionState(async (s: State, f: FormData) => { const r = await action(s, f); if (!r.error) form.current?.reset(); return r; }, {});
  return <form ref={form} action={run} className="say"><input type="hidden" name={name} value={id} />
    <textarea name="text" aria-label={label} placeholder={label} maxLength={1000} rows={2} required /><button className="btn" disabled={busy}>{busy ? "Sending" : "Send"}</button>
    {state.error && <p className="wrong" role="alert">{state.error}</p>}</form>;
}

// Accept, or open a small box to say what should change
export function Answer({ order, price, accept, change, yes, no, children }: { order: number; no?: ReactNode; price?: number; accept: Action; change: Action; yes: string; children?: ReactNode }) {
  const [a, yesRun, yesBusy] = useActionState(accept, {}), [c, noRun, noBusy] = useActionState(change, {}), [open, setOpen] = useState(false);
  return <><div className="acts answer"><form action={yesRun}><input type="hidden" name="order" value={order} />{price && <input type="hidden" name="price" value={price} />}<button className="btn main" disabled={yesBusy}>{yes}</button></form>
    {children}<button className="btn" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Ask for a change</button>{no}</div>
    {a.error && <p className="wrong" role="alert">{a.error}</p>}
    {open && <form action={noRun}><input type="hidden" name="order" value={order} /><label className="field"><span>What should change?</span><textarea name="text" maxLength={1000} rows={3} required autoFocus /></label>
      {c.error && <p className="wrong" role="alert">{c.error}</p>}<button className="btn wide" disabled={noBusy}>Send to the team</button></form>}</>;
}

export function FileButton({ order, file, label, main, name }: { order: number; file: string | null; label: string; main?: boolean; name: string }) {
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({}), router = useRouter();
  async function send(f: File) {
    const type = FILE_TYPES[f.name.split(".").pop()!.toLowerCase()];
    if (!type) return setState({ error: "Choose a PDF, photo, Excel, CSV, Word or text file." });
    if (!f.size) return setState({ error: "This file is empty." });
    if (f.size > 10 * 1024 * 1024) return setState({ error: "This file is over 10 MB. Choose a smaller one." });
    setState({ busy: true });
    try {
      const start = await startFile(order, f.name, file);
      if (!start.url) return setState({ error: start.error });
      const sent = await fetch(start.url, { method: "PUT", headers: { "Content-Type": type, "x-upsert": "true" }, body: f });
      const end = sent.ok ? await finishFile(order, start.id!, f.name) : { error: "The file could not be sent. Please try again." };
      setState({ error: end.error }); if (!end.error) router.refresh();
    } catch { setState({ error: "The connection dropped. Please try again." }); }
  }
  return <span className="file"><label className={`btn ${main ? "main" : ""}`} aria-disabled={state.busy}>{state.busy ? "Sending" : label}
    <input type="file" aria-label={`${label}: ${name}`} disabled={state.busy} accept={Object.keys(FILE_TYPES).map(x => "." + x).join()} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) send(f); }} /></label>
    {state.error && <span className="wrong" role="alert">{state.error}</span>}</span>;
}

export function LinkForm({ action, button }: { action: Action; button: string }) {
  const [state, run, busy] = useActionState(action, {}), [copied, setCopied] = useState("");
  return <form action={run}><label className="field"><span>Email address</span><input type="email" name="email" required maxLength={254} autoComplete="off" /></label>
    {state.error && <p className="wrong" role="alert">{state.error}</p>}<button className="btn wide" disabled={busy}>{button}</button>
    {state.link && <div className="link" role="status"><p>{state.done}</p><input readOnly aria-label="Invite link" value={state.link} onFocus={e => e.target.select()} />
      <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(state.link!).then(() => setCopied(state.link!))}>{copied === state.link ? "Copied" : "Copy link"}</button></div>}</form>;
}

export const PrintButton = () => <button type="button" className="btn main" onClick={() => print()}>Print or save as PDF</button>;
