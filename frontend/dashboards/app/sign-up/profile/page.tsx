import { redirect } from "next/navigation";
import { beBuilder } from "../../actions";
import { createProfile } from "../../account/actions";
import { Form } from "../../forms";
import { AboutFields } from "../../about";
import { hereCountry, myDetails } from "@/lib/details";
import { COUNTRIES } from "@/lib/identity";
import { Door } from "../../parts";
import { needBuyer } from "@/lib/menu";
import { call } from "@/lib/orders";

// The first step for a new client. Staff who joined by invite and businesses with a name never see it.
export const metadata = { title: "Create your profile" };
export default async function Page() {
  const { me } = await needBuyer(), b = await call<{ name: string; is_owner: boolean }>("my_business");
  if (b.name || !b.is_owner) redirect("/"); // Also runs right after saving, and opens the website
  return <Door title="Create your agent buyer profile"><p className="sub">Hello, {me.name}. Tell us about your business. You can change this later.</p>
    <Form action={createProfile} button="Save my profile"><label className="field"><span>Business name</span><input name="name" maxLength={80} autoComplete="organization" required /></label>
      <label className="field"><span>Social media account (optional)</span><input name="social" inputMode="url" maxLength={300} placeholder="https://instagram.com/yourshop" autoComplete="off" /><small>The link to your Instagram, Facebook or other page.</small></label>
      <label className="field"><span>Website link (optional)</span><input name="website" inputMode="url" maxLength={300} placeholder="https://yourshop.com" autoComplete="url" /></label><AboutFields d={await myDetails()} here={await hereCountry()} countries={COUNTRIES} /></Form>
    <form action={beBuilder} className="after">Here to sell agents? <button className="link-btn">Create an agent seller profile</button></form></Door>;
}
