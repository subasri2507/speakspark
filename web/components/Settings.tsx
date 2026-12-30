"use client";

import { useEffect, useState } from "react";
import { api, messageOf, type Me } from "@/lib/api";

type Class = { id: number; name: string };

export function Settings({ me, onChange, onLeave }: { me: Me; onChange: () => Promise<void>; onLeave: () => void }) {
  const [first, setFirst] = useState(me.challenge_times[0] ?? "");
  const [second, setSecond] = useState(me.challenge_times[1] ?? "");
  const [quietStart, setQuietStart] = useState(me.quiet_start);
  const [quietEnd, setQuietEnd] = useState(me.quiet_end);
  const [message, setMessage] = useState("");
  const [classes, setClasses] = useState<Class[]>([]);
  const [code, setCode] = useState("");
  const [alerts, setAlerts] = useState<NotificationPermission | "none">("none");

  const loadClasses = async () => setClasses(await api<Class[]>("/classes"));
  useEffect(() => {
    if ("Notification" in window) setAlerts(Notification.permission);
    void run(loadClasses);
  }, []);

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
      {alerts !== "none" && (
        <>
          <h2>Alerts</h2>
          {alerts === "default" ? (
            <button className="plain" onClick={async () => setAlerts(await Notification.requestPermission())}>
              Show an alert when a challenge arrives
            </button>
          ) : (
            <p className="note">
              {alerts === "granted"
                ? "Alerts are on while SpeakSpark is open in a tab."
                : "Alerts are blocked in your browser's site settings."}
            </p>
          )}
        </>
      )}
      <h2>Classes</h2>
      <p className="note">Your teacher sees your email, scores and activity, but never your answers or chats.</p>
      {classes.length > 0 && (
        <ul className="list">
          {classes.map((group) => (
            <li key={group.id}>
              <strong>{group.name}</strong>
              <button className="plain" onClick={() => run(async () => {
                await api(`/classes/${group.id}/membership`, "DELETE");
                await loadClasses();
              })}>
                Leave
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="stack" onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          await api("/classes/join", "POST", { code });
          setCode("");
          await loadClasses();
          setMessage("You joined the class.");
        });
      }}>
        <label htmlFor="class-code">Class code from your teacher</label>
        <input id="class-code" required maxLength={8} autoCapitalize="characters" autoComplete="off"
          value={code} onChange={(event) => setCode(event.target.value)} />
        <button>Join class</button>
      </form>
      <h2>Student rooms</h2>
      <button className="plain" onClick={() => run(async () => {
        await api("/me/blocks", "DELETE");
        setMessage("Everyone is unblocked.");
      })}>
        Unblock everyone
      </button>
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
