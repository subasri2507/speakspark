"use client";

import { useState } from "react";
import {
  api, BADGES, messageOf, type Challenge, type ChallengeList, type Result, type Spoken,
} from "@/lib/api";
import { hush, say } from "@/lib/speech";
import { AnswerBox } from "./AnswerBox";

const REASONS = {
  not_english: "Please answer in English.",
  off_topic: "That doesn’t answer the question yet.",
  too_short: "Good start. Say a little more.",
};

type Finished = { prompt: string; result: Result };

export function Practice({ list, reload }: { list: ChallengeList | null; reload: () => Promise<void> }) {
  const [finished, setFinished] = useState<Finished | null>(null);
  const [error, setError] = useState("");

  async function practise() {
    setError("");
    try {
      await api("/challenges", "POST");
      setFinished(null);
      await reload();
    } catch (problem) {
      setError(messageOf(problem));
    }
  }

  if (finished)
    return (
      <Feedback
        {...finished}
        onNext={() => {
          hush();
          setFinished(null);
        }}
      />
    );
  if (!list) return <p>Loading…</p>;

  const [challenge] = list.challenges;
  if (!challenge)
    return (
      <section>
        <h1>You’re all caught up</h1>
        <p>Your next challenge comes at the time you chose, or when you open a job post.</p>
        <button onClick={practise}>Practise now</button>
        {error && <p className="problem" role="alert">{error}</p>}
      </section>
    );
  return (
    <ChallengeCard key={challenge.id} challenge={challenge} list={list} reload={reload} onFinish={setFinished} />
  );
}

function ChallengeCard({
  challenge, list, reload, onFinish,
}: {
  challenge: Challenge;
  list: ChallengeList;
  reload: () => Promise<void>;
  onFinish: (finished: Finished) => void;
}) {
  const [silent, setSilent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0); // a new number clears the answer box
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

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

  const close = (action: "snooze" | "skip") =>
    run(async () => {
      hush();
      await api(`/challenges/${challenge.id}/${action}`, "POST");
      await reload();
    });

  const send = (answer: Spoken) =>
    run(async () => {
      const result = await api<Result>(`/challenges/${challenge.id}/answers`, "POST", answer);
      if (result.passed || result.tries_left <= 0) {
        onFinish({ prompt: challenge.prompt, result });
      } else {
        const left = `${result.tries_left} ${result.tries_left === 1 ? "try" : "tries"} left.`;
        setNotice([REASONS[result.reason], result.tip, left].filter(Boolean).join(" "));
        setTries(tries + 1);
      }
      await reload();
    });

  return (
    <section>
      <h1>{challenge.typed ? "Now say it aloud" : "Your challenge"}</h1>
      <p className="bubble big">{challenge.prompt}</p>
      <button className="plain" onClick={() => say(challenge.prompt)}>Hear it again</button>
      {notice && <p className="notice" role="status">{notice}</p>}
      <AnswerBox key={`${tries}${silent}`} onSend={send} busy={busy} silent={silent} minWords={challenge.min_words} />
      {error && <p className="problem" role="alert">{error}</p>}
      <div className="row quiet">
        {!challenge.typed && (
          <button className="plain" disabled={busy} onClick={() => { hush(); setSilent(!silent); }}>
            {silent ? "Speak instead" : "Can’t speak now? Type it"}
          </button>
        )}
        {list.snoozes_left > 0 && (
          <button className="plain" disabled={busy} onClick={() => close("snooze")}>
            Snooze 15 min ({list.snoozes_left} left)
          </button>
        )}
        {list.skips_left > 0 && (
          <button className="plain" disabled={busy} onClick={() => close("skip")}>Skip today</button>
        )}
      </div>
    </section>
  );
}

function Feedback({ prompt, result, onNext }: Finished & { onNext: () => void }) {
  if (!result.passed)
    return (
      <section>
        <h1>Let’s look at an example</h1>
        <p className="note">{prompt}</p>
        <p className="bubble">{result.sample}</p>
        <div className="row">
          <button onClick={onNext}>Continue</button>
          <button className="plain" onClick={() => say(result.sample ?? "")}>Hear it</button>
        </div>
      </section>
    );
  return (
    <section>
      <h1>{result.needs_voice ? "Good. Say it aloud within 24 hours." : "Well done"}</h1>
      <div className="scores">
        <p className="score"><strong>{result.score}</strong> out of 100</p>
        <dl>
          {result.wpm !== null && (
            <div><dt>Speed</dt><dd>{result.wpm} words a minute <small>(aim for 120 to 150)</small></dd></div>
          )}
          {result.filler_count !== null && (
            <div><dt>Filler words</dt><dd>{result.filler_count}</dd></div>
          )}
          <div><dt>Streak</dt><dd>{result.streak} {result.streak === 1 ? "day" : "days"}</dd></div>
        </dl>
      </div>
      {result.new_level && <p className="bubble">You moved up to level {result.new_level}!</p>}
      {result.badges.length > 0 && (
        <p className="badges">
          New badge: {result.badges.map((kind) => <span key={kind}>{BADGES[kind] ?? kind}</span>)}
        </p>
      )}
      <p className="notice">{result.tip}</p>
      {result.grammar_fixes.length > 0 && (
        <>
          <h2>Say it better</h2>
          <ul className="fixes">
            {result.grammar_fixes.map((fix, index) => (
              <li key={index}><del>{fix.said}</del> <ins>{fix.better}</ins></li>
            ))}
          </ul>
        </>
      )}
      {!result.ai && (
        <p className="note">
          Basic check only: the AI wasn’t available, so we couldn’t judge how well this fits the question.
        </p>
      )}
      <button onClick={onNext}>Continue</button>
    </section>
  );
}
