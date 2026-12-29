import { signUp } from "../actions";
import { Form } from "../forms";
import { AboutFields } from "../about";
import { NONE, hereCountry } from "@/lib/details";
import { COUNTRIES } from "@/lib/identity";
import { safePath } from "@/lib/hosts";
import { Choice, Door, Email, Password, asBuilder } from "../parts";

export const metadata = { title: "Open an account" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const { next: asked, as } = await searchParams, builder = asBuilder(as, asked), next = asked === "/builder" ? "" : safePath(asked);
  return <Door title="Open an account">{!next && <Choice page="/sign-up" builder={builder} />}<Form action={signUp} button="Open my account"><input type="hidden" name="next" value={next} /><input type="hidden" name="as" value={builder ? "builder" : "client"} /><label className="field"><span>Your name</span><input name="name" autoComplete="name" required maxLength={80} /></label><Email /><AboutFields d={NONE} here={await hereCountry()} countries={COUNTRIES} /><Password fresh /></Form>
    <p className="after">Already have one? <a href={builder ? "/sign-in?as=builder" : next ? `/sign-in?next=${next}` : "/sign-in"}>Sign in</a></p></Door>;
}
