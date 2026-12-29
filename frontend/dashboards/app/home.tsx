import type { ReactNode } from "react";
import { Mail, Face } from "./face";
import { Icon, PickFace } from "./nav";
import { myCard, teamFaces, type Card } from "@/lib/card";
import { AboutFields } from "./about";
import { saveDetails } from "./actions";
import { Form } from "./forms";
import { hereCountry, myDetails } from "@/lib/details";
import { COUNTRIES, countryName, genderName } from "@/lib/identity";
import { isSeller } from "@/lib/menu";
import { people } from "./team/shell";
import { currentTeam } from "@/lib/server";
import { call } from "@/lib/orders";
import { clock, type TeamNews } from "@/lib/workspace";

const date = (t: string) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
// The company card: an ID badge on a strap, with our logo where a photo would be
const MARK = "M458 283C495 235 550 205 615 205C650 205 685 215 712 232V117A49 49 0 0 1 810 117V412A206 206 0 0 1 604 618C548 618 497 592 460 549C418 592 362 617 295 617A212 206 0 0 1 83 411A212 206 0 0 1 295 205C365 205 420 235 458 283ZM185 362C203 318 245 290 295 290C335 290 368 312 386 345L372 358Q366 362 358 362ZM180 443H395C420 443 440 430 460 407L510 350C540 312 570 292 612 292A115 117.500 0 0 1 727 409.500A115 117.500 0 0 1 612 527C560 527 520 500 498 458C492 444 478 440 465 452C430 485 385 532 305 532C245 532 195 495 180 443Z";
// The person's name up the side. The letters get smaller for a long name, so all of it fits.
const SideName = ({ name }: { name: string }) => { const long = [...name].reduce((n, c) => n + (/[MWmw@]/.test(c) ? .9 : /[iljtfrI.' ]/.test(c) ? .36 : /[A-Z]/.test(c) ? .68 : /[a-z]/.test(c) ? .57 : .75), 0); return <svg className="side-name" viewBox="0 0 70 520" aria-hidden="true"><text transform="translate(35 260) rotate(-90)" textAnchor="middle" dominantBaseline="central" fontSize={Math.min(76, 490 / (long || 1))}>{name}</text></svg>; };
export const CompanyCard = ({ c }: { c: Card }) => { const names = c.name.trim().split(/\s+/), last = names.length > 1 ? names.pop() : ""; return <article className="badge" aria-label={`Company card of ${c.name}`}>
  <div className="strap" aria-hidden="true"><i /></div>
  <svg className="clip" viewBox="0 0 80 62" aria-hidden="true"><path d="M8 2v8q0 8 8 8h48q8 0 8-8V2" fill="none" stroke="#4A5C9E" strokeWidth="5" /><rect x="29" y="11" width="22" height="9" rx="3" fill="#6B7DBE" /><path d="M34 20h12l2 14-5 8h-6l-5-8z" fill="#4A5C9E" /><path d="M37 41q-3 12 4 16 7 0 7-8" fill="none" stroke="#6B7DBE" strokeWidth="5" strokeLinecap="round" /></svg>
  <div className="plate"><i className="hole" /><SideName name={c.name.trim()} />
    <svg className="mark" viewBox="55 42 785 605" role="img" aria-label="EzyDhandha logo"><defs><linearGradient id="badge-mark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3F8FD6" /><stop offset=".55" stopColor="#17276A" /><stop offset="1" stopColor="#0B1440" /></linearGradient></defs><path d={MARK} fill="url(#badge-mark)" fillRule="evenodd" stroke="#E5FC99" strokeWidth="9" strokeLinejoin="round" /></svg>
    <div className="facts"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M30 101L44 17Q45 12 49 11L101 1V101z" fill="#080F34" stroke="#E5FC99" strokeWidth="1.600" vectorEffect="non-scaling-stroke" /></svg>
      <h3>{names.join(" ")} <b>{last}</b></h3><p className="job"><span>Designation</span><b>{c.job}</b></p>
      <dl><dt>Email</dt><dd><Mail at={c.email} /></dd><dt>Company ID</dt><dd>{c.company_id ?? "After your profile is complete"}</dd><dt>Account opened</dt><dd>{date(c.joined)}</dd></dl></div></div></article>; };
export async function MyCard({ title = "My company card", ask = true }: { title?: string; ask?: boolean }) {
  const [c, d, team] = await Promise.all([myCard(), myDetails(), currentTeam()]), missing = ask && (!d.country || !d.gender || !d.age);
  return <section className="my-card"><div className="head"><h2>{title}</h2></div><CompanyCard c={c} /><div className="pick-face"><Face n={c.avatar} /><PickFace now={c.avatar} /></div>{missing && <p className="note">Please add your country, gender and age. <a href={team === "dev" ? "/profile" : team ? "/my-details" : await isSeller() ? "/builder/profile" : "/account/profile"}>Add them</a></p>}</section>;
}
// The same facts as a list, for profile pages
export async function MyDetails() {
  const [c, d] = await Promise.all([myCard(), myDetails()]);
  return <div className="box"><h2>Account details</h2><dl><dt>Name</dt><dd>{c.name}</dd><dt>Designation</dt><dd>{c.job}</dd><dt>Email</dt><dd><Mail at={c.email} /></dd><dt>Company ID</dt><dd>{c.company_id ?? "Not given yet"}</dd><dt>Country</dt><dd>{d.country ? countryName(d.country) : "Not given yet"}</dd><dt>Gender</dt><dd>{d.gender ? genderName(d.gender) : "Not given yet"}</dd><dt>Age</dt><dd>{d.age ?? "Not given yet"}</dd><dt>Account opened</dt><dd>{date(c.joined)}</dd></dl></div>;
}
// Country, gender and age, for the profile pages that have no form of their own for them
export async function AboutYou() {
  return <section><h2>About you</h2><Form action={saveDetails} button="Save details" className="short" keep><AboutFields d={await myDetails()} here={await hereCountry()} countries={COUNTRIES} /></Form></section>;
}

// The picture of someone on the team
export const Pal = async ({ id, size = 44 }: { id: string; size?: number }) => <Face n={(await teamFaces())[id] ?? 1} size={size} />;

// Main part on the left, the card and shortcuts on the right. On a phone they come below it.
export const Home = ({ side, children }: { side: ReactNode; children: ReactNode }) => <div className="home"><div>{children}</div><aside>{side}</aside></div>;
export async function TeamSide() {
  const [team, news] = await Promise.all([people(), call<TeamNews[]>("team_notifications", { p_before: null })]), others = team.filter(p => !p.is_me);
  return <><MyCard />
    {others.length > 0 && <section className="box quick"><h2>Message your team</h2><ul>{others.slice(0, 9).map(p => <li key={p.id}><a href={`/chat/u${p.id}`} aria-label={`Message ${p.name}`}><Pal id={p.id} size={48} /><span>{p.name.split(" ")[0]}</span></a></li>)}<li><a href="/chat/all"><span className="ring"><Icon d="M3 4h13v9H8l-5 4zM19 9h2v11l-4-3h-6v-1" /></span><span>Everyone</span></a></li></ul></section>}
    <section className="box latest"><h2>Latest news</h2>{news.length ? <ul>{news.slice(0, 4).map(n => <li key={n.id}><a href={n.href}>{n.body}</a><small>{clock(n.at)}</small></li>)}</ul> : <p className="mute">Nothing new yet.</p>}<a className="back" href="/notifications">All notifications</a></section></>;
}
export const ShopSide = ({ links }: { links: [string, string, string, string][] }) => <><MyCard /><section className="box shortcuts"><h2>Shortcuts</h2><ul>{links.map(([name, text, href, d]) => <li key={href}><a href={href}><span className="ring"><Icon d={d} /></span><span><b>{name}</b><small>{text}</small></span></a></li>)}</ul></section></>;

// The big first card: one number, a few small ones and a graph
export const Feature = ({ title, label, value, more, children }: { title: string; label: string; value: string; more: [string, string, string?][]; children?: ReactNode }) => <section className="box feature"><i className="art" aria-hidden="true" /><h2>{title}</h2><p className="big"><span>{label}</span><b>{value}</b></p><dl>{more.map(([name, n, small]) => <div key={name}><dt>{name}</dt><dd>{n}{small && <small>{small}</small>}</dd></div>)}</dl>{children}</section>;
// How much of something is done
export const Meter = ({ title, done, left, part, whole }: { title: string; done: [string, string]; left: [string, string]; part: number; whole: number }) => <section className="box meter"><h2>{title}</h2><div>{[done, left].map(([name, n]) => <p key={name}><span>{name}</span><b>{n}</b></p>)}</div><span className="rail-bar" role="img" aria-label={`${whole ? Math.round(part / whole * 100) : 0} percent`}><i style={{ width: `${whole ? Math.min(100, Math.max(0, part / whole * 100)) : 0}%` }} /></span></section>;
export const Bento = ({ first, children }: { first: ReactNode; children: ReactNode }) => <div className="bento">{first}<div>{children}</div></div>;
