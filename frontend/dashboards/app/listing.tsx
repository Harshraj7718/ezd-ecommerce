import { BUSINESS, show, type Content } from "@/lib/builder";

// The page of an agent. The builder's preview, the admin's check and the client's page all use this one, so they always match.
export const Listing = ({ a, by }: { a: Partial<Content>; by: string }) => <article className="listing"><h2>{a.name || "No name yet"}</h2><p className="sub">{a.line}</p><p className="mute">Made by {by}{a.business && `. For ${BUSINESS[a.business].toLowerCase()}`}</p>
  {a.demo && <div className="acts"><a className="btn" href={a.demo} target="_blank" rel="noopener noreferrer nofollow">Try the demo</a></div>}
  <div className="cost"><div><span>Suggested price</span><b>{show("price", a.price) || "Not set"}</b></div><div><span>Ready in</span><b>{a.days ? `${a.days} ${a.days === 1 ? "day" : "days"}` : "Not set"}</b></div><div><span>Running cost each month</span><b>{a.running === 0 ? "None" : show("running", a.running) || "Not set"}</b></div></div>
  <h3>What it does</h3><p>{a.what}</p><div className="versus"><div><h3>Before</h3><p>{a.before}</p></div><div><h3>After</h3><p>{a.after}</p></div></div>
  <h3>What you give</h3><p>{a.need}</p><h3>Tools it connects to</h3><p>{a.tools}</p><h3>Data it reads</h3><p>{a.data}</p><h3>If it stops working</h3><p>{a.fails}</p></article>;
