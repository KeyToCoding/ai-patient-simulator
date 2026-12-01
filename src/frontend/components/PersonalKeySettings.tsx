import { useEffect, useRef, useState } from "react";
import type { PersonalGeminiSession } from "../byok";

export default function PersonalKeySettings({session, onConnect, onRemove}: {
  session: PersonalGeminiSession; onConnect: () => void; onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => () => pending.current?.abort(), []);
  async function connect() {
    if (!input.current || pending.current) return;
    const key = input.current.value.trim();
    input.current.value = "";
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    try {
      await session.connect(key,controller.signal);
      if (!controller.signal.aborted) {setStatus("Google accepted your key."); onConnect();}
    } catch (e) {
      if (!controller.signal.aborted) setStatus(e instanceof Error ? e.message : "Connection failed.");
    } finally {pending.current = null; if (!controller.signal.aborted) setBusy(false);}
  }
  return <section className="space-y-2 rounded-xl border p-3 text-sm">
    <strong>Use my Gemini key</strong>
    <p className="text-xs">Your key stays in this tab. Google receives the fictional consultation and uses your project quota. Check your project’s billing tier first.</p>
    {session.connected ? <button type="button" onClick={() => {onRemove(); setStatus("Key removed.");}}>Remove connected key</button> :
      <><input ref={input} type="password" aria-label="Personal Gemini API key" autoComplete="off" spellCheck={false} maxLength={512} className="block w-full rounded border p-2" />
      <button type="button" disabled={busy} onClick={connect}>{busy ? "Checking…" : "Check key and use Gemini"}</button></>}
    <p role="status">{status || (session.connected ? "Connected to Google in this tab." : "")}</p>
  </section>;
}
