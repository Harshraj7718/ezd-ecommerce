import { tell } from "./lib/tell";

// Browser add-ons cause errors too. Only our own files count.
addEventListener("error", e => { if (e.filename?.startsWith(location.origin)) tell(e.message); });
addEventListener("unhandledrejection", e => { if (e.reason instanceof Error && e.reason.stack?.includes(location.origin)) tell(e.reason.message); });
