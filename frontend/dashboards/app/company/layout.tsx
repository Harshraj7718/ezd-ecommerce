import type { ReactNode } from "react";
import { Logo } from "../parts";
import { ThemeButton } from "../forms";
import { Store } from "../store";
import { access } from "@/lib/server";

// These pages are open to everyone. Someone who is signed in sees them inside the shop.
export default async function Layout({ children }: { children: ReactNode }) {
  const me = await access();
  return me ? <Store me={me}>{children}</Store> : <><header className="top"><Logo href="/" /><div className="end"><ThemeButton /><a className="btn" href="/sign-in">Sign in</a></div></header><main className="page">{children}</main></>;
}
