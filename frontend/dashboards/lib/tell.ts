// Reports an error that happened in the browser. At most five for each page that is opened.
let sent = 0;
export function tell(message: string) {
  if (sent++ >= 5) return;
  fetch("/api/problem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: message.slice(0, 1000), page: location.pathname }), keepalive: true }).catch(() => {});
}
