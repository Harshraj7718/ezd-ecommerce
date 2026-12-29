import { notFound } from "next/navigation";
import { changeBank, savePortfolio } from "../actions";
import { BankFields, WorkFields } from "../client";
import { myBuilder } from "../parts";
import { AboutYou, MyCard, MyDetails } from "../../home";
import { Form } from "../../forms";
import { needSeller } from "@/lib/menu";
import { countryName, paperName } from "@/lib/identity";

export const metadata = { title: "Agent seller profile" };
export default async function Page() {
  await needSeller(); const b = await myBuilder(); if (!b.open) notFound();
  return <><h1>Agent seller profile</h1><div className="split"><div><section><h2>Bank account</h2><p className="sub">{b.bank_ok ? "Checked. Payouts go here." : "An admin is checking these details. Payouts wait until then."}</p><Form action={changeBank} button="Change bank account" className="short" ask="Change your bank account? Payouts wait until an admin has checked it."><BankFields b={b} country={b.country!} fresh /></Form></section><section><h2>Portfolio</h2><p className="sub">Only our admins see this. It helps when you send a new agent.</p><Form action={savePortfolio} button="Save portfolio" className="short" keep><WorkFields b={b} /></Form></section><AboutYou /></div>
    <aside><MyCard ask={false} /><MyDetails /><div className="box"><h2>Your details</h2><dl><dt>Name buyers see</dt><dd>{b.name}</dd><dt>Full name</dt><dd>{b.legal_name}</dd><dt>Country</dt><dd>{countryName(b.country!)}</dd><dt>{paperName(b.country!, b.id_kind!)}</dt><dd>{b.id_number}</dd><dt>Commission today</dt><dd>{b.commission}%</dd></dl><p className="sub">To change your name, country or identity paper, <a href="/account/help">write to us</a>.</p></div></aside></div></>;
}
