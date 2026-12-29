import { Door } from "../parts";

export const metadata = { title: "Check your email" };
export default function Page() {
  return <Door title="Check your email"><p className="sub">We sent you a link. Open it to confirm your address. If you already have an account, sign in instead.</p><p className="after"><a href="/sign-in">Go to sign in</a></p></Door>;
}
