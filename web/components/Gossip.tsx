"use client";

import { useEffect, useRef, useState } from "react";
import { api, messageOf } from "@/lib/api";
import { canListen, hush, say } from "@/lib/speech";
import { Recorder } from "./Recorder";
import { Rooms } from "./Rooms";

type Persona = { id: string; name: string; about: string };
type Line = { mine: boolean; text: string };
type Summary = {
  ai: boolean;
  messages: number;
  mistakes: { said: string; better: string }[];
  words: { word: string; meaning: string }[];
};

export function Gossip({ adult, onChallenge }: { adult: boolean; onChallenge: () => void }) {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [chat, setChat] = useState<{ id: number; name: string } | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [aloud, setAloud] = useState(true);
  const [basic, setBasic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Persona[]>("/personas").then(setPersonas, (problem) => setError(messageOf(problem)));
    return hush;
  }, []);
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would take for a clean-up
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  const start = (persona: Persona) =>
    run(async () => {
      const reply = await api<{ id: number; name: string; opening: string }>("/chats", "POST", { persona: persona.id });
      setChat(reply);
      setLines([{ mine: false, text: reply.opening }]);
      setBasic(false);
      if (aloud) say(reply.opening);
    });

  const send = () =>
    run(async () => {
      const text = draft.trim();
      if (!text) return;
      const reply = await api<{ reply: string; ai: boolean; challenge_created: boolean }>(
        `/chats/${chat!.id}/messages`, "POST", { text },
      );
      setLines((old) => [...old, { mine: true, text }, { mine: false, text: reply.reply }]);
      setDraft("");
      setBasic(!reply.ai);
      if (aloud) say(reply.reply);
      if (reply.challenge_created) onChallenge();
    });

  const finish = () =>
    run(async () => {
      hush();
      setSummary(await api<Summary>(`/chats/${chat!.id}/summary`, "POST"));
      setChat(null);
    });

  if (summary)
    return (
      <section>
        <h1>Nice chat</h1>
        <p>You sent {summary.messages} {summary.messages === 1 ? "message" : "messages"} in English.</p>
        {summary.mistakes.length > 0 && (
          <>
            <h2>Say it better</h2>
            <ul className="fixes">
              {summary.mistakes.map((m, i) => <li key={i}><del>{m.said}</del> <ins>{m.better}</ins></li>)}
            </ul>
          </>
        )}
        {summary.words.length > 0 && (
          <>
            <h2>New words</h2>
            <ul>{summary.words.map((w, i) => <li key={i}><strong>{w.word}</strong>: {w.meaning}</li>)}</ul>
          </>
        )}
        {!summary.ai && summary.messages > 0 && (
          <p className="note">The AI wasn’t available, so there are no corrections this time.</p>
        )}
        <button onClick={() => setSummary(null)}>Back to Gossip Corner</button>
      </section>
    );

  if (!chat)
    return (
      <section>
        <h1>Gossip Corner</h1>
        <p>Relax and chat in English.</p>
        <h2>AI characters</h2>
        <p className="note">Not real people, so nobody will judge you.</p>
        <ul className="list">
          {personas.map((persona) => (
            <li key={persona.id}>
              <div><strong>{persona.name}</strong><p>{persona.about}</p></div>
              <button className="plain" disabled={busy} onClick={() => start(persona)}>Chat</button>
            </li>
          ))}
        </ul>
        {error && <p className="problem" role="alert">{error}</p>}
        <h2>Student rooms</h2>
        {adult ? (
          <Rooms />
        ) : (
          <p className="note">Rooms with other students are for ages 18 and over.</p>
        )}
      </section>
    );

  return (
    <section>
      <h1>{chat.name} <span className="tag">AI character</span></h1>
      <div className="row quiet">
        <label className="check">
          <input type="checkbox" checked={aloud}
            onChange={(event) => { setAloud(event.target.checked); if (!event.target.checked) hush(); }} />
          Read replies aloud
        </label>
        <button className="plain" disabled={busy} onClick={finish}>End chat</button>
      </div>
      <div className="chat" aria-live="polite">
        {lines.map((line, index) => (
          <p key={index} className={line.mine ? "bubble reply" : "bubble"}>{line.text}</p>
        ))}
        <div ref={end} />
      </div>
      {basic && <p className="note">The AI isn’t available right now, so replies are simple prompts.</p>}
      {error && <p className="problem" role="alert">{error}</p>}
      <form className="stack" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <label htmlFor="message">Your message</label>
        <textarea id="message" rows={2} maxLength={1000} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <div className="row">
          <button disabled={busy || !draft.trim()}>{busy ? "Sending…" : "Send"}</button>
          {canListen() && <Recorder small onDone={(text) => setDraft(text.slice(0, 1000))} />}
        </div>
      </form>
    </section>
  );
}
