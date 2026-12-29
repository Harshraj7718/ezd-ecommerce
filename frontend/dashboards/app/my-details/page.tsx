import { saveDetails } from "../actions";
import { AboutFields } from "../about";
import { Form } from "../forms";
import { Door } from "../parts";
import { hereCountry, myDetails } from "@/lib/details";
import { COUNTRIES } from "@/lib/identity";
import { needPerson } from "@/lib/server";

// For admins and super admins, who have no profile page. The link is in the menu under their picture.
export const metadata = { title: "My details" };
export default async function Page() {
  await needPerson();
  return <Door title="My details"><p className="sub">Only you and our super admins see your gender and age.</p><Form action={saveDetails} button="Save details" keep><AboutFields d={await myDetails()} here={await hereCountry()} countries={COUNTRIES} /></Form><p className="after"><a href="/">Back to your dashboard</a></p></Door>;
}
