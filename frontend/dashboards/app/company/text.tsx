import type { ReactNode } from "react";

export const PAGES = [["Terms and conditions", "/company/terms", "Orders, payments, refunds and selling on EzyDhandha"], ["Company policy", "/company/policy", "Your details, your files and what we allow in the shop"], ["Payment policy", "/company/payments", "Payment links, receipts and refunds"], ["Contact details", "/company/contact", "How to reach our team"]];
export type Part = [title: string, ...lines: ReactNode[]];
export const Text = ({ title, intro, parts, on }: { title: string; intro: string; parts: Part[]; on: string }) => <article className="legal"><h1>{title}</h1><p className="sub">{intro} Last changed on 29 December 2026.</p>
  {parts.map(([name, ...lines]) => <section key={name}><h2>{name}</h2>{lines.map((l, i) => <p key={i}>{l}</p>)}</section>)}
  <nav className="acts" aria-label="More about EzyDhandha">{PAGES.filter(p => p[1] !== on).map(([name, href]) => <a className="btn" key={href} href={href}>{name}</a>)}</nav></article>;
