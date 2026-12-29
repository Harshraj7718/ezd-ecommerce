import { saveProfile } from "../actions";
import { ProfileFields } from "../client";
import { devPage } from "../parts";
import { MyCard, MyDetails } from "../../home";
import { Form } from "../../forms";
import { hereCountry, myDetails } from "@/lib/details";
import { COUNTRIES } from "@/lib/identity";

export const metadata = { title: "My profile" };
export default async function Page({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const fresh = (await searchParams).new === "1", here = await hereCountry();
  return devPage("profile", async s => { const d = await myDetails(); return s.employee_id
    ? <><h1>My profile</h1>{fresh && <p className="good" role="status">Your profile is complete. You can start work now.</p>}{fresh && <p><a className="btn main" href="/">Start work</a></p>}<div className="split"><div>
      <Form action={saveProfile} button="Save changes" className="form" keep><ProfileFields s={s} countries={COUNTRIES} d={d} here={here} /></Form></div><aside><MyCard ask={false} /><MyDetails /><p className="sub">Your company ID stays the same, even if your name changes.</p></aside></div></>
    : <><h1>{s.ready ? "My profile" : "Complete your profile"}</h1><p className="sub">{s.ready ? "Fill this in to get your company ID." : "Fill this in first. Projects, tickets and the team chat open as soon as it is saved."}</p><div className="split"><div><Form action={saveProfile} button={s.ready ? "Save profile" : "Save and start work"} className="form" keep><ProfileFields s={s} countries={COUNTRIES} d={d} here={here} /></Form></div>
      <aside><MyCard ask={false} /><div className="box"><h2>Company ID</h2><p>You get it when you save. It is made from EZY and your first name, for example EZY-IMRAN-01.</p></div><div className="box"><h2>Who sees your details</h2><p>Admins see your email and the last four digits of your account. Only a super admin sees the full number, because they send your pay. Other developers see only your name and company ID.</p></div></aside></div></>; });
}
