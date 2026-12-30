"use client";

import { useEffect, useState } from "react";
import { api, messageOf, type Spoken } from "@/lib/api";
import { canListen, say } from "@/lib/speech";
import { AnswerBox } from "./AnswerBox";

type Done = { onDone: () => void };

export function Login({ onDone }: Done) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (sent) {
        await api("/auth/verify", "POST", { email, code });
        onDone();
      } else {
        const reply = await api<{ demo_code: string | null }>("/auth/request-code", "POST", { email });
        setDemoCode(reply.demo_code);
        setSent(true);
      }
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="welcome">
      <section className="pitch">
        <h1>SpeakSpark</h1>
        <p className="bubble">“We’re hiring! Tell me about yourself.”</p>
        <p className="bubble reply">Give me thirty seconds. I’ve practised this.</p>
        <p>Short speaking challenges every day, built from the jobs you’re looking at.</p>
      </section>
      <form className="stack" onSubmit={submit}>
        <h2>{!sent ? "Sign in" : demoCode ? "Enter your code" : "Check your email"}</h2>
        {sent ? (
          <>
            {demoCode && (
              <p className="notice">Demo on this computer: no email is sent. Your code is <strong>{demoCode}</strong>.</p>
            )}
            <label htmlFor="code">{demoCode ? "6-digit code" : `6-digit code sent to ${email}`}</label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </>
        ) : (
          <>
            <label htmlFor="email">College email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </>
        )}
        {error && <p className="problem" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? "Please wait…" : sent ? "Sign in" : "Send code"}</button>
        {sent && (
          <button type="button" className="plain" onClick={() => { setSent(false); setCode(""); setError(""); }}>
            Use another email
          </button>
        )}
      </form>
    </main>
  );
}

export function Consent({ onDone }: Done) {
  const [nickname, setNickname] = useState("");
  const [born, setBorn] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      await api("/me/consent", "POST", { accepted, birth_date: born, nickname });
      onDone();
    } catch (problem) {
      setError(messageOf(problem));
    }
  }

  return (
    <main className="narrow">
      <h1>Before you start</h1>
      <ul>
        <li>The microphone is on only while you hold the button. We never store your voice recording.</li>
        <li>
          Your browser turns speech into text. It may send the audio to its maker, such as Google,
          Microsoft or Apple, to do this.
        </li>
        <li>
          We keep the text of your answers and chats for 90 days, and your scores until you delete
          your account.
        </li>
        <li>
          The text, without your name or email, may be sent to an outside AI service to check it. Don’t
          share private details in answers or chats.
        </li>
        <li>If you join a class, your teacher sees your email, scores and activity, but not your answers.</li>
        <li>
          Messages in student rooms show your nickname. If someone reports one, faculty at your
          college can read it.
        </li>
        <li>You can delete everything at any time in Settings.</li>
      </ul>
      <form className="stack" onSubmit={submit}>
        <label htmlFor="nickname">Nickname</label>
        <input id="nickname" required maxLength={40} value={nickname}
          onChange={(event) => setNickname(event.target.value)} />
        <label htmlFor="born">Date of birth</label>
        <input id="born" type="date" required value={born}
          onChange={(event) => setBorn(event.target.value)} />
        <label className="check">
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
          I understand and agree
        </label>
        {error && <p className="problem" role="alert">{error}</p>}
        <button disabled={!accepted}>Continue</button>
      </form>
    </main>
  );
}

export function Placement({ onDone }: Done) {
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Spoken[]>([]);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<string[]>("/placement").then(setQuestions, (problem) => setError(messageOf(problem)));
    setTyping(!canListen());
  }, []);

  async function send(all: Spoken[]) {
    setBusy(true);
    setError("");
    try {
      await api("/placement", "POST", { answers: all });
      onDone();
    } catch (problem) {
      setError(messageOf(problem));
      setBusy(false);
    }
  }

  function next(answer: Spoken) {
    const all = [...answers, answer];
    setAnswers(all);
    if (all.length === questions.length) send(all);
  }

  const question = questions[answers.length];
  return (
    <main className="narrow">
      <h1>Find your level</h1>
      {question ? (
        <>
          <p className="note">Question {answers.length + 1} of {questions.length}. Longer answers give a better result.</p>
          <p className="bubble">{question}</p>
          <button className="plain" onClick={() => say(question)}>Hear the question</button>
          <AnswerBox key={`${answers.length}${typing}`} onSend={next} busy={false} silent={typing}
            minWords={10} sendLabel="Next" />
          <button className="plain" onClick={() => setTyping(!typing)}>
            {typing ? "Speak instead" : "Type instead"}
          </button>
        </>
      ) : (
        <p>{busy ? "Working out your level…" : error ? "" : "Loading…"}</p>
      )}
      {error && <p className="problem" role="alert">{error}</p>}
      {error && answers.length === questions.length && questions.length > 0 && (
        <button onClick={() => send(answers)}>Try again</button>
      )}
    </main>
  );
}
