"use client";
import { startTransition, useActionState, type FormEvent } from "react";
import { people, type Found, type Person } from "../../actions";
import { countryName, genderName } from "@/lib/identity";
import { ROLE_NAMES } from "@/lib/hosts";

const date = (t: string) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
export function People({ blocked }: { blocked: Person[] }) {
  const [state, run, busy] = useActionState<Found, FormData>(people, { text: "" });
  const send = (ask?: string) => (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (ask && !confirm(ask)) return; const f = new FormData(e.currentTarget); startTransition(() => run(f)); };
  const row = (p: Person) => <li key={p.id}><span><b>{p.name}{p.is_me && " (you)"}</b><small>{[p.roles.map(r => ROLE_NAMES[r]).join(", ") || "Agent buyer", p.business, p.email].filter(Boolean).join(", ")}</small>{p.block ? <small className="bad" suppressHydrationWarning>Blocked {date(p.block.at)} by {p.block.by ?? "a closed account"}: {p.block.reason}</small> : <small suppressHydrationWarning>Since {date(p.since)}</small>}{(p.details.country || p.details.gender) && <small suppressHydrationWarning>{[p.details.country && countryName(p.details.country), p.details.gender && p.details.gender !== "unsaid" && genderName(p.details.gender), p.details.age && `${p.details.age} years old`].filter(Boolean).join(", ")}</small>}</span>
    {p.block ? <form action={run} onSubmit={send(`Unblock ${p.name}? They can sign in again.`)}><input type="hidden" name="user" value={p.id} /><input type="hidden" name="do" value="unblock" /><button className="btn" disabled={busy}>Unblock</button></form>
      : !p.is_me && <div className="decide"><details><summary className="btn">Block</summary><form action={run} onSubmit={send(`Block ${p.name}? They are signed out at once.`)}><input type="hidden" name="user" value={p.id} /><input type="hidden" name="do" value="block" /><label className="field"><span>Why? Only super admins see this</span><input name="reason" maxLength={300} required /></label><button className="btn main wide" disabled={busy}>Block this account</button></form></details></div>}</li>;
  return <><form className="find" role="search" action={run} onSubmit={send()}><input type="search" name="text" aria-label="Search accounts" placeholder="Name, email or business" minLength={3} required /><button className="btn" disabled={busy}>Search</button></form>
    {state.error && <p className="wrong" role="alert">{state.error}</p>}{state.done && <p className="good" role="status">{state.done}</p>}
    {state.list && <section><h2>Found</h2>{state.list.length ? <ul className="rows">{state.list.map(row)}</ul> : <p className="empty">Nobody found for &ldquo;{state.text}&rdquo;.</p>}{state.list.length === 20 && <p className="sub">Only the first 20 are shown. Type more to narrow it down.</p>}</section>}
    <section><h2>Blocked accounts</h2>{blocked.length ? <ul className="rows">{blocked.map(row)}</ul> : <p className="empty">No blocked accounts.</p>}</section></>;
}
