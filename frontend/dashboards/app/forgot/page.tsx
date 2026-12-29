import { forgot } from "../actions";
import { Form } from "../forms";
import { Door, Email } from "../parts";

export const metadata = { title: "New password" };
export default function Page() {
  return <Door title="Forgot your password?"><p className="sub">We will email you a link to choose a new one.</p><Form action={forgot} button="Send the link"><Email /></Form><p className="after"><a href="/sign-in">Back to sign in</a></p></Door>;
}
