import { useEffect, useRef, useState } from "react";
import type { PersonalGeminiSession } from "../byok";

import type { Patient } from "../../db/patients";

export default function PersonalKeySettings({session, patient, onDraft, onIssue, onConnect, onRemove}: {
  session: PersonalGeminiSession; patient: Patient; onDraft: (editing: boolean) => void; onIssue: (message: string) => void; onConnect: () => void; onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => pending.current?.abort(), []);
  const pasteVersion = useRef(0);
  async function pasteKey() {
    const field = input.current;
    if (!field || pending.current) return;
    const version = ++pasteVersion.current;
    const manual = "Long-press the key field and choose Paste, or type your key.";
    setVisible(false);
    let message = manual;
    try {
      if (navigator.clipboard?.readText) {
        const value = (await navigator.clipboard.readText()).trim();
        if (input.current !== field || version !== pasteVersion.current) return;
        if (value && value.length <= field.maxLength && !/\s/u.test(value)) {
          field.value = value;
          onDraft(true);
          message = "Key pasted. Tap Connect and test Gemini.";
        } else {
          message = "Copy the API key first. " + manual;
        }
      }
    } catch {
      message = "Clipboard access is unavailable. " + manual;
    }
    if (input.current === field && version === pasteVersion.current) {
      field.focus();
      setStatus(message);
    }
  }

  async function connect() {
    if (!input.current || pending.current) return;
    pasteVersion.current++;
    const key = input.current.value.trim();
    input.current.value = "";
    setVisible(false);
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    onIssue("Personal Gemini connection incomplete. Reconnect in Settings.");
    onDraft(true);
    try {
      const reply = await session.connect(key,controller.signal,patient);
      if (!controller.signal.aborted) {setStatus(reply.text); onDraft(false); onConnect();}
    } catch (e) {
      if (!controller.signal.aborted) {
        const message = e instanceof Error ? e.message : "Connection failed.";
        onIssue(message);
        setStatus(message);
      }
    } finally {pending.current = null; if (!controller.signal.aborted) setBusy(false);}
  }
  return <form id="personal-connect" onSubmit={event => { event.preventDefault(); void connect(); }} className="space-y-2 rounded-xl border p-3 text-sm">
    <strong>Personal Gemini API key</strong>
    <p className="text-xs">Your key stays in this tab. Google receives the fictional consultation and uses your project quota. Check your project’s billing tier first.</p>
    <p><a className="underline" href="https://aistudio.google.com/api-keys" target="_blank" rel="noreferrer">Get a key in Google AI Studio</a>. Choose a project, then Create API key.</p>
    {session.connected ? <button type="button" onClick={() => {onRemove(); setStatus("Key removed.");}}>Disconnect and remove key</button> :
      <><label htmlFor="personal-key">Type or paste your key</label><input id="personal-key" autoCapitalize="none" autoCorrect="off" ref={input} onInput={event => { pasteVersion.current++; onDraft(Boolean(event.currentTarget.value.trim())); }} type={visible ? "text" : "password"} aria-label="Personal Gemini API key" autoComplete="off" spellCheck={false} maxLength={512} className="block w-full rounded border p-2" />
      <button className="mr-4 min-h-11 rounded border px-3" type="button" disabled={busy} onClick={pasteKey}>Paste from Clipboard</button>
      <button className="mr-4 min-h-11 underline" type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "Hide key" : "Show key"}</button>
      <button className="min-h-11 rounded bg-teal-800 px-3 text-white" type="submit" disabled={busy}>{busy ? "Checking…" : "Connect and test Gemini"}</button></>}
    {!session.connected && <p>Connecting sends one fictional patient question to Google and may try another model if needed.</p>}
    <p role="status">{session.connected ? "Connected · " + session.model : status || "Disconnected"}</p>
    {session.connected && status && <p>Generated test reply: {status}</p>}
    <p>Google attempts in this tab: {session.attemptCount}</p>
  </form>;
}
