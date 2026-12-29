import type { ReactNode } from "react";
import { Store } from "../store";
import { needPerson } from "@/lib/server";

export default async function Layout({ children }: { children: ReactNode }) {
  const { me } = await needPerson();
  return <Store me={me}>{children}</Store>;
}
