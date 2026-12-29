"use client";
import { useEffect } from "react";
import { tell } from "@/lib/tell";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Errors with a digest come from the server, which has already reported them.
  useEffect(() => { if (!error.digest) tell(error.message); }, [error]);
  return <main className="door"><div className="box"><h1>This page did not load</h1><p className="sub">Something is not answering. Wait a moment, then try again.</p><button className="btn main wide" onClick={reset}>Try again</button></div></main>;
}
