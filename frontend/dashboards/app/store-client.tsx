"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { Menu } from "@/lib/menu";
import type { News } from "@/lib/news";

const ICONS: Record<string, string> = {
  "/account": "M3 11 12 3l9 8v10h-6v-6H9v6H3z", "/account/orders": "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10", "/account/payments": "M2 6h20v12H2zM2 10h20M6 15h4", "/account/files": "M6 2h8l5 5v15H6zM14 2v5h5M9 13h7M9 17h7",
  "/account/help": "M4 4h16v12H9l-5 4zM8 8h8M8 12h5", "/account/profile": "M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6", "/builder": "M5 8h14v11H5zM12 8V4M9 13v2M15 13v2M2 12v4M22 12v4", "/builder/earnings": "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "/builder/profile": "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM3.5 21c1-4.5 4.5-6 8.5-6s7.5 1.5 8.5 6"
};

export function AccountLinks({ menu, label, className }: { menu: Menu; label: string; className?: string }) {
  const path = usePathname(), nav = useRef<HTMLElement>(null);
  // The longest match wins, so an order page lights up Orders and not Your account.
  const here = menu.map(l => l.href).filter(h => path === h || path.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0];
  // On a phone the links are one row that slides. Bring the open page into view.
  useEffect(() => { const row = nav.current, on = row?.querySelector<HTMLElement>("[aria-current]"); if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; }, [here]);
  return <nav ref={nav} className={className} aria-label={label}>{menu.map(l => <a key={l.href} href={l.href} aria-current={l.href === here ? "page" : undefined}>
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[l.href]} /></svg><span>{l.name}</span>{!!l.waiting && <b className="num" aria-label={`${l.waiting} waiting for you`}>{l.waiting}</b>}</a>)}</nav>;
}

// A button that opens a small panel. It closes on a click outside, on Escape and when the focus leaves.
export function Drop({ button, label, className, children, onOpen }: { button: ReactNode; label: string; className: string; children: ReactNode; onOpen?: () => void }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const shut = (e: Event) => { if (!box.current?.contains(e.target as Node)) box.current?.removeAttribute("open"); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && box.current?.open) { box.current.open = false; box.current.querySelector("summary")?.focus(); } };
    document.addEventListener("click", shut); document.addEventListener("focusin", shut); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", shut); document.removeEventListener("focusin", shut); document.removeEventListener("keydown", key); };
  }, []);
  return <details ref={box} className={className} onToggle={e => { if (e.currentTarget.open) onOpen?.(); }}><summary aria-label={label} title={label}>{button}</summary><div className="drop">{children}</div></details>;
}

// Notifications. It looks for new ones when the person comes back to this tab, and opening it marks them as read.
export function Bell({ first }: { first: News }) {
  const [news, setNews] = useState(first);
  useEffect(() => setNews(first), [first]);
  useEffect(() => {
    const look = () => { if (document.visibilityState === "visible") fetch("/api/news").then(r => r.ok ? r.json() : null).then(n => { if (n) setNews(n); }).catch(() => {}); };
    document.addEventListener("visibilitychange", look); return () => document.removeEventListener("visibilitychange", look);
  }, []);
  const seen = () => { if (news.unread) fetch("/api/news", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ upto: news.list[0].id }) }).then(r => { if (r.ok) setNews(n => ({ ...n, unread: 0 })); }).catch(() => {}); };
  return <Drop className="bell" label={news.unread ? `Notifications, ${news.unread} new` : "Notifications"} onOpen={seen} button={<><svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21.500h4" /></svg>{news.unread > 0 && <b className="dot">{news.unread > 99 ? "99+" : news.unread}</b>}</>}>
    <p className="hello">Notifications</p>{news.list.length ? <ul>{news.list.map(n => <li key={n.id}><a href={n.href} className={n.fresh ? "fresh" : undefined}><span>{n.body}<small>{n.ago}{n.fresh && ", new"}</small></span></a></li>)}</ul> : <p className="nothing">Nothing yet. News about your account shows up here.</p>}</Drop>;
}

// The website keeps the cart in this browser (assets/js/order.js).
export function CartCount() {
  const [n, setN] = useState(0);
  useEffect(() => { const read = () => { try { const c = JSON.parse(localStorage.getItem("ezd-cart") ?? "[]"); setN(Array.isArray(c) ? new Set(c).size : 0); } catch { setN(0); } }; read(); addEventListener("pageshow", read); addEventListener("storage", read); return () => { removeEventListener("pageshow", read); removeEventListener("storage", read); }; }, []);
  return n ? <b className="dot">{n}<span className="gone"> in your cart</span></b> : null;
}
