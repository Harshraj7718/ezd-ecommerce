import { newPassword } from "../actions";
import { Form } from "../forms";
import { Door, Password } from "../parts";
import { needPerson } from "@/lib/server";

export const metadata = { title: "Choose a new password" };
export default async function Page() {
  await needPerson();
  return <Door title="Choose a new password"><p className="sub">Your other devices will be signed out.</p><Form action={newPassword} button="Save password"><Password fresh /></Form></Door>;
}
