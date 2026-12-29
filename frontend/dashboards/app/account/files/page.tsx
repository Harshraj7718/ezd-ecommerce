import { FileButton } from "../client";
import { FILE_WORDS } from "@/lib/files";
import { needBuyer } from "@/lib/menu";
import { active, code, day, myOrders, names } from "@/lib/orders";

export const metadata = { title: "Files" };
export default async function Page() {
  await needBuyer();
  const orders = await myOrders(), rows = orders.flatMap(o => o.files.filter(f => f.uploaded_at || !o.closed_at).map(f => ({ o, f }))).sort((a, b) => Number(!!a.f.uploaded_at) - Number(!!b.f.uploaded_at)), open = orders.filter(active);
  return <><h1>Files</h1><p className="sub">Menus, product lists, logos and price sheets. {FILE_WORDS}. Never put passwords in a file.</p>
    <section><h2>Files for your orders</h2>{rows.length ? <ul className="rows">{rows.map(({ o, f }) => <li key={f.id}><span><b>{f.asked ? f.label : f.file_name}</b><small>{f.uploaded_at ? `${f.asked ? `${f.file_name}, sent` : "Sent"} ${day(f.uploaded_at)} for ${names(o)}` : `Needed for ${names(o)}`}</small></span>
      <span className="btns">{f.uploaded_at && <a className="btn" href={`/account/files/${f.id}`}>Download</a>}{!o.closed_at && <FileButton order={o.id} file={f.id} label={f.uploaded_at ? "Replace" : "Choose file"} main={!f.uploaded_at} name={f.label} />}</span></li>)}</ul> : <p className="empty">No files yet. When the team needs one, it shows up here.</p>}</section>
    {open.length > 0 && <section><h2>Add another file</h2><ul className="rows">{open.map(o => <li key={o.id}><span><b>{names(o)}</b><small>{code(o)}</small></span><FileButton order={o.id} file={null} label="Add a file" name={code(o)} /></li>)}</ul></section>}</>;
}
