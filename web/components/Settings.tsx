"use client";

import { useState } from "react";
import { api, messageOf, type Me } from "@/lib/api";

export function Settings({ me, onChange, onLeave }: { me: Me; onChange: () => Promise<void>; onLeave: () => void }) {
  const [first, setFirst] = useState(me.challenge_times[0] ?? "");
  const [second, setSecond] = useState(me.challenge_times[1] ?? "");
  const [quietStart, setQuietStart] = useState(me.quiet_start);
  const [quietEnd, setQuietEnd] = useState(me.quiet_end);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<void>) {
    setMessage("");
    try {
      await action();
    } catch (problem) {
      setMessage(messageOf(problem));
    }
  }

  const save = () =>
    run(async () => {
      await api("/me/settings", "PATCH", {
        challenge_times: [first, second].filter(Boolean),
        quiet_start: quietStart,
        quiet_end: quietEnd,
      });
      await onChange();
      setMessage("Saved.");
    });

  const time = (id: string, label: string, value: string, set: (value: string) => void, required = false) => (
    <div>
      <label htmlFor={id}>{label}</label>
      <input id={id} type="time" required={required} value={value} onChange={(event) => set(event.target.value)} />
    </div>
  );

  return (
    <section>
      <h1>Settings</h1>
      <form className="stack" onSubmit={(event) => { event.preventDefault(); save(); }}>
        <h2>Daily challenges</h2>
        <p className="note">Times are in India time. Keep SpeakSpark open in a tab to hear them.</p>
        <div className="pair">
          {time("first", "First challenge", first, setFirst)}
          {time("second", "Second challenge", second, setSecond)}
        </div>
        <h2>Quiet hours</h2>
        <p className="note">Nothing is spoken aloud between these times.</p>
        <div className="pair">
          {time("quiet-start", "From", quietStart, setQuietStart, true)}
          {time("quiet-end", "Until", quietEnd, setQuietEnd, true)}
        </div>
        <button>Save</button>
      </form>
      {message && <p className="notice" role="status">{message}</p>}
      <h2>Account</h2>
      <p className="note">Signed in as {me.email}</p>
      <div className="row">
        <button className="plain" onClick={() => run(async () => { await api("/auth/logout", "POST"); onLeave(); })}>
          Sign out
        </button>
        <button
          className="plain danger"
          onClick={() => {
            if (confirm("Delete your account, answers, chats and scores? This cannot be undone."))
              run(async () => { await api("/me", "DELETE"); onLeave(); });
          }}
        >
          Delete my data
        </button>
      </div>
    </section>
  );
}
