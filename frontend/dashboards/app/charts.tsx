import type { ReactNode } from "react";

// The small charts on the overview pages. Every mark has its number beside it, so nothing depends on colour alone.
export const many = (n: number, one: string) => `${n} ${n === 1 ? one : one + "s"}`;
export const Tiles = ({ list }: { list: [string, string][] }) => <div className="cost tiles">{list.map(([name, n]) => <div key={name}><span>{name}</span><b>{n}</b></div>)}</div>;
// A ring with the total in the middle. A small gap keeps the parts apart.
export const Stack = ({ title, groups, count, one }: { title: string; groups: string[][]; count: number[]; one: string }) => { const total = count.reduce((a, b) => a + b, 0), R = 42, round = 2 * Math.PI * R, gap = count.filter(n => n > 0).length > 1 ? 3 : 0;
  return <figure className="box ring-box"><figcaption>{title}</figcaption><div><div className="donut" role="img" aria-label={`${title}: ${many(total, one)}`}><svg viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r={R} className="none" />
    {count.map((n, g) => { const long = n / (total || 1) * round, from = count.slice(0, g).reduce((a, b) => a + b, 0) / (total || 1) * round; return n > 0 && <circle key={g} cx="52" cy="52" r={R} className={`s${g}`} strokeDasharray={`${Math.max(long - gap, 1)} ${round}`} strokeDashoffset={-from}><title>{`${groups[g][0]}: ${many(n, one)}`}</title></circle>; })}</svg><p><span>Total</span><b>{total}</b></p></div>
    <ul className="legend">{groups.map(([name, text], g) => <li key={name}><i className={`g${g}`} aria-hidden="true" /><span>{name}<small>{text}</small></span><b>{count[g]}</b></li>)}</ul></div></figure>; };

// One bar for each name, with its number beside it
export const Bars = ({ title, list, empty }: { title: string; list: { key: string; name: string; n: number; text: string }[]; empty: string }) => { const top = Math.max(...list.map(x => x.n), 1); return <figure className="box"><figcaption>{title}</figcaption>{list.length ? <ul className="best per">{list.map(x => <li key={x.key} data-tip={`${x.name}: ${x.text}`}><span>{x.name}</span><span className="paid-bar"><span className="line-bar"><i style={{ width: `${x.n / top * 100}%` }} /></span><small>{x.text}</small></span></li>)}</ul> : <p className="mute">{empty}</p>}</figure>; };

// Two numbers side by side for each week
export const Pairs = ({ title, names, bars }: { title: string; names: [string, string]; bars: { name: string; full: string; n: [number, number] }[] }) => { const top = Math.max(...bars.flatMap(b => b.n), 1);
  return <figure className="box full"><figcaption>{title}</figcaption><ul className="keys">{names.map((name, g) => <li key={name}><i className={`g${g}`} aria-hidden="true" />{name}</li>)}</ul><ul className="months pairs">{bars.map(b => <li key={b.name} data-tip={`${b.full}: ${b.n[0]} ${names[0].toLowerCase()}, ${b.n[1]} ${names[1].toLowerCase()}`}><div>{b.n.map((n, g) => <span key={g}><b aria-label={`${names[g]} ${n}`}>{n}</b><i className={`g${g}`} style={{ height: `calc((100% - 26px) * ${n / top})` }} /></span>)}</div><span>{b.name}</span></li>)}</ul></figure>; };

// The last six months, oldest first
export type Month = { name: string; full: string; has: (at: string) => boolean };
export function lastMonths(): Month[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
    return { name: d.toLocaleDateString("en", { month: "short", timeZone: "UTC" }), full: d.toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" }), has: at => { const t = new Date(at); return t.getUTCFullYear() === d.getUTCFullYear() && t.getUTCMonth() === d.getUTCMonth(); } };
  });
}
export const Months = ({ title, bars }: { title: string; bars: { name: string; n: number; label: string; tip: string; more?: ReactNode }[] }) => { /* the numbers and names need this much of the height, so the bars keep their true proportions */ const room = bars.some(b => b.more) ? 76 : 54, top = Math.max(...bars.map(b => b.n), 1);
  return <figure className="box"><figcaption>{title}</figcaption><ul className="months">{bars.map(b => <li key={b.name} data-tip={b.tip}><b>{b.label}</b><i style={{ height: `calc((100% - ${room}px) * ${b.n / top})` }} /><span>{b.name}{b.more}</span></li>)}</ul></figure>; };
