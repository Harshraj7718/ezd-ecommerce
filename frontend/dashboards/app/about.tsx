"use client";
import { useEffect, useState } from "react";
import { GENDERS, type Countries } from "@/lib/identity";
import type { Details } from "@/lib/details";

// Which country uses this time zone. The browser knows both, so nothing is sent anywhere.
function zoneCountry(countries: Countries) {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone.replace("Asia/Kolkata", "Asia/Calcutta");
    return countries.find(([c]) => { const l = new Intl.Locale(`und-${c}`) as Intl.Locale & { getTimeZones?: () => string[]; timeZones?: string[] }; return (l.getTimeZones?.() ?? l.timeZones ?? []).some(z => z.replace("Asia/Kolkata", "Asia/Calcutta") === zone); })?.[0] ?? "";
  } catch { return ""; }
}

// A saved country always wins. Without one, the form starts with the country the person is in, and they can change it.
export function useCountry(saved: string | null | undefined, here: string, countries: Countries) {
  // start is what the form goes back to when it clears itself, so it must be the saved or guessed country, not an empty box.
  const [start, setStart] = useState(saved || here), [country, setCountry] = useState(start), [guessed, setGuessed] = useState(!saved && !!here);
  // The device's own time zone first: the address of a visit can belong to a network in another country.
  useEffect(() => { if (saved) return; const c = zoneCountry(countries); if (c) { setStart(c); setCountry(c); setGuessed(true); } }, []);
  return { country, field: <label className="field"><span>Country you live in</span><select key={start} name="country" defaultValue={start} onChange={e => { setCountry(e.target.value); setGuessed(false); }} autoComplete="country" required><option value="">Choose your country</option>{countries.map(([c, name]) => <option key={c} value={c}>{name}</option>)}</select>{guessed && <small>Filled in from your location. Change it if it is wrong.</small>}</label> };
}

export const GenderAge = ({ d }: { d: Details }) => <div className="pair"><label className="field"><span>Gender</span><select name="gender" defaultValue={d.gender ?? ""} required><option value="">Choose</option>{GENDERS.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
  <label className="field"><span>Age</span><input name="age" type="number" inputMode="numeric" min={18} max={100} defaultValue={d.age ?? ""} required /><small>18 or older.</small></label></div>;

export function AboutFields({ d, here, countries }: { d: Details; here: string; countries: Countries }) {
  const { field } = useCountry(d.country, here, countries), name = countries.find(([c]) => c === d.country)?.[1];
  return <>{d.fixed ? <div className="field"><span>Country you live in</span><b>{name}</b><small>This comes from the details we use to pay you.</small></div> : field}<GenderAge d={d} /></>;
}
