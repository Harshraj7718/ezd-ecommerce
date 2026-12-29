import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { needPerson } from "./server";
import { call, myOrders, myPlace, todo } from "./orders";
import type { MyAgent, MyBuilder } from "./builder";

export type Menu = { name: string; href: string; waiting?: number }[];
const HELP = { name: "Help", href: "/account/help" };

// A client account only buys and a builder account only sells. The choice at sign-in decides which one opens.
export const isSeller = cache(async () => (await myPlace((await cookies()).get("side")?.value)).page === "/builder");
export async function needBuyer() { const who = await needPerson(); if (await isSeller()) redirect("/builder"); return who; }
export async function needSeller() { const who = await needPerson(); if (!await isSeller()) redirect("/account"); return who; }

// The website header and the account pages show this same menu.
export async function accountMenu(): Promise<Menu> {
  if (!await isSeller()) return [{ name: "Your account", href: "/account" }, { name: "Orders", href: "/account/orders", waiting: (await myOrders()).filter(todo).length }, { name: "Payments", href: "/account/payments" },
    { name: "Files", href: "/account/files" }, { name: "Business profile", href: "/account/profile" }, HELP];
  if (!(await call<MyBuilder>("my_builder")).open) return [{ name: "Agent seller application", href: "/builder" }, HELP];
  return [{ name: "Overview", href: "/builder", waiting: (await call<MyAgent[]>("my_agents")).filter(a => a.status === "changes").length }, { name: "Earnings", href: "/builder/earnings" }, { name: "Agent seller profile", href: "/builder/profile" }, HELP];
}
