"use client";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { setAvatar } from "./actions";
import { FACES, Face } from "./face";
import { Drop } from "./store-client";

export type Link = { key: string; name: string; href: string; icon: string; count?: number; word?: string };
export const Icon = ({ d }: { d: string }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
export const Num = ({ l }: { l: Link }) => l.count ? <b className="num" aria-label={`${l.count} ${l.word ?? "to do"}`}>{l.count > 99 ? "99+" : l.count}</b> : null;
const Item = ({ l, on }: { l: Link; on: string }) => <a href={l.href} aria-current={l.key === on ? "page" : undefined}><span className="ring"><Icon d={l.icon} /></span><span>{l.name}</span><Num l={l} /></a>;

// The menu of a team dashboard: pills on top, a rail of icons at the side, and on a phone a bar at the bottom.
export function Pills({ list, on, label }: { list: Link[]; on: string; label: string }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => { const row = nav.current, here = row?.querySelector<HTMLElement>("[aria-current]"); if (row && here) row.scrollLeft = here.offsetLeft - (row.clientWidth - here.offsetWidth) / 2; }, []);
  return <nav ref={nav} className="pills" aria-label={label}>{list.map(l => <a key={l.key} href={l.href} aria-current={l.key === on ? "page" : undefined}><Icon d={l.icon} /><span>{l.name}</span><Num l={l} /></a>)}</nav>;
}
export const Rail = ({ list, on }: { list: Link[]; on: string }) => <nav className="rail" aria-label="Developer work">{list.map(l => <Item key={l.key} l={l} on={on} />)}</nav>;
export function Dock({ main, work, on }: { main: Link[]; work: Link[]; on: string }) {
  const all = [...main, ...work], quick = [...main.slice(0, 3), ...all.filter(l => l.key === "chat")], rest = all.filter(l => !quick.includes(l)), waiting = rest.reduce((n, l) => n + (l.count ?? 0), 0);
  return <nav className="dock" aria-label="Quick menu">{quick.map(l => <Item key={l.key} l={l} on={on} />)}
    <Drop className={rest.some(l => l.key === on) ? "all here" : "all"} label={waiting ? `All pages, ${waiting} waiting` : "All pages"} button={<><span className="ring"><Icon d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></span><span>All pages</span>{waiting > 0 && <b className="num">{waiting > 99 ? "99+" : waiting}</b>}</>}><div className="sheet">{all.map(l => <Item key={l.key} l={l} on={on} />)}</div></Drop></nav>;
}

// Type a few letters to open any page. Admins who work on orders can also search orders from here.
export function Finder({ list, orders }: { list: Link[]; orders: boolean }) {
  const [text, setText] = useState(""), box = useRef<HTMLInputElement>(null), word = text.trim().toLowerCase(), found = list.filter(l => l.name.toLowerCase().includes(word)), search = `/orders?q=${encodeURIComponent(text.trim())}`;
  return <Drop className="finder" label="Find a page" onOpen={() => box.current?.focus()} button={<><Icon d="M10.500 3.500a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5" /><span>Find a page</span></>}>
    <form onSubmit={e => { e.preventDefault(); const to = found[0]?.href ?? (orders && word ? search : ""); if (to) location.href = to; }}><input ref={box} type="search" value={text} onChange={e => setText(e.target.value)} aria-label="Page name" placeholder={orders ? "Page name, order or business" : "Page name"} /></form>
    <div>{found.map(l => <a key={l.key} href={l.href}><Icon d={l.icon} /><span>{l.name}</span><Num l={l} /></a>)}{orders && word && <a href={search}><Icon d="M10.500 3.500a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5" /><span>Search orders for &ldquo;{text.trim()}&rdquo;</span></a>}{!found.length && !(orders && word) && <p className="mute">No page with that name.</p>}</div></Drop>;
}

export const Me = ({ face, name, children }: { face: number; name: string; children: ReactNode }) => <Drop className="me" label={`Your account, ${name}`} button={<Face n={face} />}>{children}</Drop>;

export function PickFace({ now }: { now: number }) {
  const [state, run, busy] = useActionState(setAvatar, {});
  return <details className="faces"><summary className="btn">Change picture</summary><form action={run}><fieldset disabled={busy}><legend className="gone">Choose your picture</legend>{FACES.map((name, i) => <button key={name} name="avatar" value={i + 1} aria-label={name} title={name} aria-pressed={now === i + 1}><Face n={i + 1} size={48} /></button>)}</fieldset></form>{state.error && <p className="wrong" role="alert">{state.error}</p>}</details>;
}
