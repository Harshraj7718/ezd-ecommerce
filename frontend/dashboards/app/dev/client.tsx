"use client";
import { GenderAge, useCountry } from "../about";
import type { Details } from "@/lib/details";
import { BankFields } from "../builder/client";
import type { Countries } from "@/lib/identity";
import type { Staff } from "@/lib/workspace";

// The country decides which bank details we ask for.
export function ProfileFields({ s, countries, d, here }: { s: Staff; countries: Countries; d: Details; here: string }) {
  const { country, field } = useCountry(s.country ?? d.country, here, countries);
  return <><input type="hidden" name="first" value={s.employee_id ? "" : "1"} />
    <fieldset><legend>About you</legend><label className="field"><span>Full name</span><input name="name" defaultValue={s.name} maxLength={80} autoComplete="name" required /></label>
      <label className="field"><span>Email address</span><input name="email" type="email" defaultValue={s.email} maxLength={200} autoComplete="email" required /><small>Where we write to you about work and pay. You keep signing in with the same email as now.</small></label>
      {field}<GenderAge d={d} /></fieldset>
    {country && <fieldset><legend>Where we pay you</legend><BankFields b={{ ...s, country: s.country ?? undefined, bank_name: s.bank_name ?? undefined, bank_last: s.bank_last ?? undefined, bank_code: s.bank_code ?? undefined }} country={country} /></fieldset>}</>;
}
