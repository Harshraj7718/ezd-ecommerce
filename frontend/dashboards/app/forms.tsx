"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { POWERS } from "@/lib/hosts";
import { checkCode, startCode, createInvite, createLogin, type State } from "./actions";

type Action = (s: State, f: FormData) => Promise<State>;

// Sends the form without clearing it, so nothing typed is lost when there is a mistake. It clears only after it worked, unless keep is on.
export function useForm(action: Action, ask?: string, keep = false) {
  const [state, run, busy] = useActionState(action, {}), form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.go) location.assign(state.go); else if (!keep && !state.error && !state.link) form.current?.reset(); }, [state]);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (ask && !confirm(ask)) return; const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => run(f)); };
  return { state, busy, props: { ref: form, action: run, onSubmit } };
}

export function Form({ action, button, children, className = "", ask, keep }: { action: Action; button: string; children?: ReactNode; className?: string; ask?: string; keep?: boolean }) {
  const { state, busy, props } = useForm(action, ask, keep);
  return <form {...props} className={className}>
    {children}
    {state.error && <p className="wrong" role="alert">{state.error}</p>}
    {state.done && <p className="good" role="status">{state.done}</p>}
    <button className="btn main wide" disabled={busy}>{busy ? "Please wait" : button}</button>
  </form>;
}

// One small button in a list. Asks first when the action takes something away.
export function RowButton({ action, label, ask, main, values }: { action: Action; label: string; ask?: string; main?: boolean; values: Record<string, string> }) {
  const [state, run, busy] = useActionState(action, {});
  return <form action={run} onSubmit={e => { if (ask && !confirm(ask)) e.preventDefault(); }}>
    {Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    <button className={main ? "btn main" : "btn"} disabled={busy}>{label}</button>
    {state.error && <p className="wrong" role="alert">{state.error}</p>}
  </form>;
}

const CodeField = () => <label className="field"><span>6-digit code</span><input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus /></label>;

export function EnterCode({ factor, next }: { factor: string; next: string }) {
  return <Form action={checkCode} button="Continue"><input type="hidden" name="factor" value={factor} /><input type="hidden" name="next" value={next} /><CodeField /></Form>;
}

export function SetUpCode() {
  const [set, start, busy] = useActionState(startCode, {});
  if (!set.qr) return <form action={start}>{set.error && <p className="wrong" role="alert">{set.error}</p>}<button className="btn main wide" disabled={busy}>Show my code to scan</button></form>;
  return <>
    <img className="qr" src={set.qr} alt="Code to scan with your phone app" width={200} height={200} />
    <details><summary>Cannot scan it?</summary><p>Type this key into the app: <code>{set.secret}</code></p></details>
    <EnterCode factor={set.factor!} next="" />
  </>;
}

export const Powers = ({ on }: { on?: string[] }) => <fieldset className="powers"><legend>What this admin does</legend>{POWERS.map(([key, name, text]) => <label className="tick" key={key}><input type="checkbox" name="power" value={key} defaultChecked={!on || on.includes(key)} /><span><b>{name}</b><small>{text}</small></span></label>)}</fieldset>;

// 16 letters and numbers. Left out: the ones that look alike, such as 0 and O.
const LETTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
const strong = () => { for (;;) { const p = [...crypto.getRandomValues(new Uint32Array(16))].map(n => LETTERS[n % LETTERS.length]).join(""); if (/\d/.test(p) && /[a-z]/i.test(p)) return p; } };
// Shown as plain text, because the super admin passes it on.
export function NewPassword() {
  const box = useRef<HTMLInputElement>(null);
  return <div className="field make"><label><span>Password</span><input ref={box} name="password" required minLength={10} maxLength={72} autoComplete="off" autoCapitalize="none" spellCheck={false} /></label><button type="button" className="btn" onClick={() => { box.current!.value = strong(); box.current!.focus(); }}>Make one for me</button><small>At least 10 characters, with a letter and a number.</small></div>;
}

export function LoginForm() {
  const [role, setRole] = useState("admin"), [made, setMade] = useState(""), [copied, setCopied] = useState(""), form = useRef<HTMLFormElement>(null), last = useRef<FormData>(null);
  const [state, run, busy] = useActionState(createLogin, {});
  // The password is shown once, from what was typed here. The server never sends it back.
  useEffect(() => { const f = last.current; if (!state.link || !f) return; setMade(`Name: ${f.get("name")}\nAddress: ${state.link}\nEmail: ${f.get("email")}\nPassword: ${f.get("password")}`); last.current = null; form.current?.reset(); setRole("admin"); }, [state]);
  return <><form ref={form} className="login-form" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); last.current = f; setMade(""); startTransition(() => run(f)); }}>
    <label className="field"><span>Full name</span><input name="name" required maxLength={80} autoComplete="off" /></label>
    <label className="field"><span>Email address</span><input type="email" name="email" required maxLength={254} autoComplete="off" /></label>
    <label className="field"><span>Dashboard</span><select name="role" value={role} onChange={e => setRole(e.target.value)}><option value="admin">Admin</option><option value="developer">Core developer</option></select></label>
    <NewPassword />{role === "admin" && <Powers />}
    {state.error && <p className="wrong" role="alert">{state.error}</p>}
    <button className="btn main" disabled={busy}>{busy ? "Please wait" : "Create the login"}</button></form>
    {made && <div className="box made" role="status"><h3>Login created</h3><p className="sub">Give these details to the person. We cannot show the password again.</p><pre>{made}</pre><button type="button" className="btn" onClick={() => navigator.clipboard.writeText(made).then(() => setCopied(made))}>{copied === made ? "Copied" : "Copy details"}</button></div>}</>;
}

export function InviteForm() {
  const [state, run, busy] = useActionState(createInvite, {}), [copied, setCopied] = useState(""), [role, setRole] = useState("admin");
  return <form action={run} className="invite">
    <label className="field"><span>Email address</span><input type="email" name="email" required maxLength={254} autoComplete="off" /></label>
    <label className="field"><span>Role</span><select name="role" value={role} onChange={e => setRole(e.target.value)}>
      <option value="admin">Admin</option><option value="developer">Core developer</option><option value="super_admin">Super admin</option><option value="builder">Agent seller</option></select></label>
    <button className="btn main" disabled={busy}>Make invite link</button>
    {role === "admin" && <Powers />}
    {state.error && <p className="wrong" role="alert">{state.error}</p>}
    {state.link && <div className="link" role="status"><p>{state.done}</p><input readOnly aria-label="Invite link" value={state.link} onFocus={e => e.target.select()} />
      <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(state.link!).then(() => setCopied(state.link!))}>{copied === state.link ? "Copied" : "Copy link"}</button></div>}
  </form>;
}

export function ThemeButton() {
  return <button type="button" className="round" aria-label="Switch colour theme" onClick={() => {
    const root = document.documentElement, t = root.dataset.theme === "dark" ? "light" : "dark"; root.dataset.theme = t; try { localStorage.setItem("ezd-theme", t); } catch {}
  }}><svg className="i on-light" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z" /></svg><svg className="i on-dark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.500" /><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2 2M17.400 17.400l2 2M4.600 19.400l2-2M17.400 6.600l2-2" /></svg></button>;
}
