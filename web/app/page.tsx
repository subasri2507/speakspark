"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Gossip } from "@/components/Gossip";
import { Jobs } from "@/components/Jobs";
import { Practice } from "@/components/Practice";
import { Progress } from "@/components/Progress";
import { Settings } from "@/components/Settings";
import { Consent, Login, Placement } from "@/components/Welcome";
import { api, ApiError, messageOf, type ChallengeList, type Me } from "@/lib/api";
import { hush, say } from "@/lib/speech";

const TABS = ["Practice", "Jobs", "Gossip", "Progress", "Settings"] as const;
type Tab = (typeof TABS)[number];

export default function Page() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [error, setError] = useState("");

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
  if (!me.level) return <Placement onDone={load} />;
  return <Home me={me} reloadMe={load} onLeave={() => setMe(null)} />;
}

function Home({ me, reloadMe, onLeave }: { me: Me; reloadMe: () => Promise<void>; onLeave: () => void }) {
  const [tab, setTab] = useState<Tab>("Practice");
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
        {tab === "Jobs" && <Jobs onChallenge={async () => { setTab("Practice"); await reload(); }} />}
        {tab === "Gossip" && <Gossip onChallenge={reload} />}
        {tab === "Progress" && <Progress />}
        {tab === "Settings" && <Settings me={me} onChange={reloadMe} onLeave={onLeave} />}
      </main>
    </>
  );
}
