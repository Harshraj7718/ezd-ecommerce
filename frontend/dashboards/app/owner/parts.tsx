import type { ReactNode } from "react";
import { NoAccess, Shell } from "../parts";
import { badges, workLinks } from "../team/links";
import { needTeam, type Access } from "@/lib/server";
import { call } from "@/lib/orders";
import { teamPayouts, teamRefunds, type Payout, type RefundRow } from "@/lib/admin";
import type { Content, Key } from "@/lib/builder";

const PAGES: [string, string, string, string][] = [["overview", "Overview", "/", "M4 20V10M10 20V4M16 20v-7M22 20H2"], ["money", "Money", "/money", "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"], ["team", "Team", "/team", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.6-4 3.4-6 7-6s6.400 2 7 6M16 3.500a4 4 0 0 1 0 7M18 15.500c2.200.8 3.600 2.600 4 5.500"],
  ["accounts", "Accounts", "/accounts", "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4"], ["appeals", "Appeals", "/appeals", "M12 3v18M6 21h12M4 7h16M4 7l-2.500 7h5zM20 7l-2.500 7h5z"], ["settings", "Settings", "/settings", "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"], ["activity", "Activity", "/activity", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2"]];
export type AppealRow = { id: number; builder: string; person: string; email: string; body: string; sent_at: string; status: "sent" | "opened" | "declined"; answer: string; decided_at: string | null; decided_by: string | null; agent_id: number | null; agent: string | null;
  no_by?: string | null; no_why?: string; about?: string; past_work?: string; portfolio?: string; github?: string; linkedin?: string; files?: { id: string; name: string }[]; builder_id?: string; listing?: Content | null; comments?: Partial<Record<Key, string>> | null; can_decide?: boolean };
export type Data = { me: Access; payouts: Payout[]; toPay: Payout[]; large: RefundRow[]; appeals: AppealRow[]; open: AppealRow[] };

// Every super admin page goes through here. Nothing is loaded before the access check has passed.
export async function ownerPage(on: string, body: (d: Data) => ReactNode | Promise<ReactNode>) {
  const { me, allowed } = await needTeam("owner");
  if (!allowed) return <NoAccess me={me} label="Super admin" />;
  const [payouts, refunds, appeals] = await Promise.all([teamPayouts(), teamRefunds(), call<AppealRow[]>("list_appeals")]);
  const toPay = payouts.filter(y => y.status === "prepared"), large = refunds.filter(r => r.status === "asked" && r.amount > r.refund_limit), open = appeals.filter(a => a.status === "sent");
  const count: Record<string, number> = { money: toPay.length + large.length, appeals: open.length };
  // The page first, then the numbers: opening a chat clears its number.
  const page = await body({ me, payouts, toPay, large, appeals, open }), team = await badges();
  return <Shell me={me} label="Super admin" on={on} main={PAGES.map(([key, name, href, icon]) => ({ key, name, href, icon, count: count[key] }))} work={workLinks(team)}>{page}</Shell>;
}
