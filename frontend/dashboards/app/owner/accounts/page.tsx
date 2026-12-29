import { ownerPage } from "../parts";
import { People } from "./people";
import type { Person } from "../../actions";
import { call } from "@/lib/orders";

export const metadata = { title: "Accounts" };
export default () => ownerPage("accounts", async () => <><h1>Accounts</h1><p className="sub">A blocked person is signed out at once and cannot sign in. Their orders and records stay. A blocked seller&apos;s agents leave the shop and payouts stop.</p><People blocked={await call<Person[]>("list_blocked")} /></>);
