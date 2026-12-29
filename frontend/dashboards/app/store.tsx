import type { ReactNode } from "react";
import { Logo, Notice } from "./parts";
import { ThemeButton } from "./forms";
import { AccountLinks, Bell, CartCount, Drop } from "./store-client";
import { PAGES } from "./company/text";
import { accountMenu, isSeller } from "@/lib/menu";
import { Face } from "./face";
import { myCard } from "@/lib/card";
import { myNews } from "@/lib/news";
import type { Access } from "@/lib/server";

// The same top bar and footer as the website (frontend/website/assets/js/home.js), so an account page is one more page of the shop.
const SHOPS = [["Online shops", "/online-shops/"], ["Restaurants", "/restaurants/"], ["Clinics", "/clinics/"], ["Real estate", "/real-estate/"], ["Salons and gyms", "/salons-and-gyms/"], ["Coaching and tuition", "/coaching-and-tuition/"]];
const NAV = [["All bots", "/bots/"], ...SHOPS, ["How it works", "/how-it-works/"]];
const FOOT: [string, string[][]][] = [["Businesses", SHOPS],
  ["Popular bots", [["WhatsApp Sales Agent", "/online-shops/?bot=whatsapp-sales"], ["Order-taking Agent", "/restaurants/?bot=order-taking"], ["Appointment Management", "/clinics/?bot=appointments"], ["Product Photography", "/online-shops/?bot=product-photo"]]],
  ["Help", [["How it works", "/how-it-works/"], ["How you pay", "/how-it-works/#payment"], ["Questions", "/how-it-works/#faq"], ["Ask our team", "/account/help"], ...PAGES.map(p => [p[0], p[1]])]]];
const Links = ({ list }: { list: string[][] }) => <>{list.map(([name, href]) => <a key={href} href={href}>{name}</a>)}</>;
const Icon = ({ d }: { d: string }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

export async function Store({ me, children }: { me: Access; children: ReactNode }) {
  const [menu, seller, news, c] = await Promise.all([accountMenu(), isSeller(), myNews(), myCard()]), waiting = menu.reduce((n, l) => n + (l.waiting ?? 0), 0);
  return <><a className="skip" href="#main">Skip to content</a>
    <header className="shop">
      <Drop className="only-phone" label="Menu" button={<Icon d="M3 6h18M3 12h18M3 18h18" />}><nav aria-label="Shop"><Links list={NAV} /></nav></Drop>
      <Logo href="/" />
      <form className="seek" action="/bots/" role="search"><input type="search" name="q" placeholder="Search bots, tasks or businesses" aria-label="Search bots" maxLength={100} /><button aria-label="Search"><Icon d="M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5" /></button></form>
      <div className="tools"><Bell first={news} />
        <Drop className="mine-drop" label={`Your account, ${me.name}`} button={<><Face n={c.avatar} size={34} /><span className="first">{me.name.split(" ")[0]}</span>{waiting > 0 && <b className="dot">{waiting}<span className="gone"> waiting for you</span></b>}</>}>
          <div className="holder"><Face n={c.avatar} size={48} /><div><b>Hello, {me.name}</b><small>{c.job}, {c.company_id}</small></div></div><AccountLinks menu={menu} label="Account menu" />
          <div className="only-phone theme-row">Colour theme<ThemeButton /></div>
          <form method="post" action="/api/sign-out"><button className="btn">Sign out</button></form></Drop>
        <span className="wide-only"><ThemeButton /></span>
        {!seller && <a className="round cart" href="/order/" aria-label="Your cart"><Icon d="M2 4h3l3 11h10l3-8H6M9 17.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM17 17.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z" /><CartCount /></a>}</div></header>
    <nav className="shops" aria-label="Shop"><Links list={NAV} /></nav>
    <Notice />
    <div className="frame store"><AccountLinks menu={menu} label="Your account" className="mine" /><main id="main" tabIndex={-1}>{children}</main></div>
    <footer className="foot"><div><div><img src="/assets/logo-full-white.svg" alt="EzyDhandha" width={150} height={27} /><p>AI agents and automations for everyday business work.</p></div>
      {[...FOOT, ["Your account", menu.map(l => [l.name, l.href])] as (typeof FOOT)[0]].map(([title, list]) => <div key={title}><h2>{title}</h2><Links list={list} /></div>)}</div>
      <p>© 2026 EzyDhandha. Built and delivered by Zariva AI.</p></footer></>;
}
