"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FacultyHome } from "@/components/FacultyHome";
import { Gossip } from "@/components/Gossip";
import { Jobs, type Job } from "@/components/Jobs";
import { Practice } from "@/components/Practice";
import { Progress } from "@/components/Progress";
import { Settings } from "@/components/Settings";
import { Consent, Login, Placement } from "@/components/Welcome";
import { api, ApiError, messageOf, type ChallengeList, type Me } from "@/lib/api";
import { hush, say } from "@/lib/speech";

const TABS = ["Practice", "Jobs", "Gossip", "Progress", "Settings"] as const;
type Tab = (typeof TABS)[number];

/** A job post sent by the phone's Share menu (?text=) or the browser extension (#text=). */
function takeSharedJob(): Job | null {
  const params = new URLSearchParams(location.search || location.hash.slice(1));
  const text = [params.get("text"), params.get("url")].filter(Boolean).join("\n");
  if (!text) return null;
  history.replaceState(null, "", "/");
  return { title: (params.get("title") ?? "").slice(0, 120), text: text.slice(0, 20000) };
}

function alertFor(prompt: string) {
  if (!document.hidden || !("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const note = new Notification("Your speaking challenge", { body: prompt });
    note.onclick = () => window.focus();
  } catch {
    // Android Chrome only allows alerts from a service worker
  }
}

export default function Page() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [shared, setShared] = useState<Job | null>(null);
  useEffect(() => {
    const job = takeSharedJob();
    if (job) setShared(job);
  }, []);

  const load = useCallback(async () => {
    try {
      setMe(await api<Me>("/me"));
      setError("");
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 401) setMe(null);
      else setError(messageOf(problem));
    }
  }, []);
  useEffect(() => void load(), [load]);

  if (me === undefined)
    return (
      <main className="narrow">
        {error ? (
          <>
            <p className="problem" role="alert">{error}</p>
            <button onClick={load}>Try again</button>
          </>
        ) : (
          <p>Loading…</p>
        )}
      </main>
    );
  if (!me) return <Login onDone={load} />;
  if (!me.consented) return <Consent onDone={load} />;
  if (me.needs_parent)
    return (
      <main className="narrow">
        <h1>A parent needs to agree first</h1>
        <p>You are under 18. Ask your college for the parent consent form. Your account opens once they record it.</p>
        <button onClick={load}>Check again</button>
      </main>
    );
  if (me.role === "faculty") return <FacultyHome onLeave={() => setMe(null)} />;
  if (!me.level) return <Placement onDone={load} />;
  return <Home shared={shared} me={me} reloadMe={load} onLeave={() => setMe(null)} />;
}

function Home({ me, shared, reloadMe, onLeave }: {
  me: Me;
  shared: Job | null;
  reloadMe: () => Promise<void>; onLeave: () => void }) {
  const [tab, setTab] = useState<Tab>(shared ? "Jobs" : "Practice");
  const [list, setList] = useState<ChallengeList | null>(null);
  const [error, setError] = useState("");
  const spoken = useRef(new Set<string>());

  const reload = useCallback(async () => {
    try {
      const next = await api<ChallengeList>("/challenges");
      setList(next);
      setError("");
      const [challenge] = next.challenges;
      if (!challenge || !next.speak) return;
      // Speak each challenge once. It is spoken again after a snooze.
      const waiting = new Set(next.challenges.map((item) => `${item.id}`));
      for (const id of spoken.current) if (!waiting.has(id)) spoken.current.delete(id);
      if (!spoken.current.has(`${challenge.id}`)) {
        spoken.current.add(`${challenge.id}`);
        say(challenge.prompt);
        alertFor(challenge.prompt);
      }
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 401) onLeave();
      else setError(messageOf(problem));
    }
  }, [onLeave]);

  useEffect(() => {
    void reload();
    const timer = setInterval(reload, 60_000);
    return () => clearInterval(timer);
  }, [reload]);

  const waiting = list?.challenges.length ?? 0;
  return (
    <>
      <header>
        <span className="brand">SpeakSpark</span>
        <nav>
          {TABS.map((name) => (
            <button key={name} aria-current={tab === name ? "page" : undefined}
              onClick={() => { hush(); setTab(name); }}>
              {name}
              {name === "Practice" && waiting > 0 && <span className="count">{waiting}</span>}
            </button>
          ))}
        </nav>
      </header>
      <main className="narrow">
        {error && <p className="problem" role="alert">{error}</p>}
        {tab === "Practice" && <Practice list={list} reload={reload} />}
        {tab === "Jobs" && <Jobs shared={shared} onChallenge={async () => { setTab("Practice"); await reload(); }} />}
        {tab === "Gossip" && <Gossip adult={me.adult} onChallenge={reload} />}
        {tab === "Progress" && <Progress />}
        {tab === "Settings" && <Settings me={me} onChange={reloadMe} onLeave={onLeave} />}
      </main>
    </>
  );
}
