import type { Metadata } from "next";
import type { ReactNode } from "react";
import { currentTeam } from "@/lib/server";
import "./app.css";

export const metadata: Metadata = { title: { default: "EzyDhandha", template: "%s | EzyDhandha" }, icons: "/assets/logo.svg", robots: { index: false, follow: false } };
// Every page depends on who is signed in, so none is stored ahead of time.
export const dynamic = "force-dynamic";

// The team dashboards open in light. The shop pages open in dark, like the website. The sun button changes either.
export default async function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" data-theme={(await currentTeam()) ? "light" : "dark"} suppressHydrationWarning><head>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Prata&family=Roboto:wght@400..700&display=swap" />
    <script dangerouslySetInnerHTML={{ __html: 'try{var s=localStorage.getItem("ezd-theme");if(s)document.documentElement.dataset.theme=s}catch(e){}' }} /></head>
    <body>{children}</body></html>;
}
