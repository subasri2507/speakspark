"use client";

import { useState } from "react";
import { api, messageOf } from "@/lib/api";

// Made-up examples
const SAMPLES = [
  { title: "Junior Java Developer", text: "We are hiring freshers. Job description: build and test web services with Java and SQL, and explain your work to the team." },
  { title: "Customer Support Associate", text: "Hiring for our Chennai office. Job description: answer customer calls and emails, solve problems politely and write short reports." },
  { title: "Data Analyst Intern", text: "Six-month internship. The interview includes a short presentation. You will clean data, build charts and share findings." },
];

export type Job = { title: string; text: string };

export function Jobs({ shared, onChallenge }: { shared: Job | null; onChallenge: () => Promise<void> }) {
  const [title, setTitle] = useState(shared?.title ?? "");
  const [text, setText] = useState(shared?.text ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function practise(job: Job) {
    setBusy(true);
    setMessage("");
    try {
      const reply = await api<{ challenge_created: boolean }>("/triggers", "POST", job);
      if (reply.challenge_created) await onChallenge();
      else
        setMessage(
          "No new challenge this time. Either no keyword such as “hiring” was found, or you had a job challenge in the last 30 minutes.",
        );
    } catch (problem) {
      setMessage(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Practise for a job</h1>
      <p>Paste a job post and answer a question about it.</p>
      <form className="stack" onSubmit={(event) => { event.preventDefault(); practise({ title, text }); }}>
        <label htmlFor="title">Job title</label>
        <input id="title" maxLength={120} required value={title} onChange={(event) => setTitle(event.target.value)} />
        <label htmlFor="post">Job post</label>
        <textarea id="post" rows={5} maxLength={20000} required value={text} onChange={(event) => setText(event.target.value)} />
        <button disabled={busy}>Give me a challenge</button>
      </form>
      {message && <p className="notice" role="status">{message}</p>}
      <h2>Or try an example</h2>
      <ul className="list">
        {SAMPLES.map((job) => (
          <li key={job.title}>
            <div><strong>{job.title}</strong><p>{job.text}</p></div>
            <button className="plain" disabled={busy} onClick={() => practise(job)}>Practise</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
