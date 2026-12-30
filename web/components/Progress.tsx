"use client";

import { useEffect, useState } from "react";
import { api, BADGES, messageOf } from "@/lib/api";

type Week = { answers: number; average: number | null };
type Data = {
  this_week: Week;
  last_week: Week;
  badges: string[];
  level: string;
  streak: number;
  best_streak: number;
  answers: { score: number; wpm: number | null; prompt: string; at: string }[];
};

function weekText({ this_week: now, last_week: before }: Data) {
  if (now.average === null) return "No spoken answers in the last 7 days.";
  const answers = `${now.answers} ${now.answers === 1 ? "answer" : "answers"}, average score ${now.average}.`;
  if (before.average === null) return answers;
  const change = now.average - before.average;
  if (change === 0) return `${answers} The same as the week before.`;
  return `${answers} That is ${Math.abs(change)} ${change > 0 ? "higher" : "lower"} than the week before.`;
}

export function Progress() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Data>("/progress").then(setData, (problem) => setError(messageOf(problem)));
  }, []);

  if (error) return <p className="problem" role="alert">{error}</p>;
  if (!data) return <p>Loading…</p>;
  return (
    <section>
      <h1>{data.streak === 0 ? "Start a new streak today" : `${data.streak}-day streak`}</h1>
      <p>Level {data.level}. Your best streak is {data.best_streak} {data.best_streak === 1 ? "day" : "days"}.</p>
      <h2>Last 7 days</h2>
      <p>{weekText(data)}</p>
      {data.badges.length > 0 && (
        <>
          <h2>Badges</h2>
          <p className="badges">{data.badges.map((kind) => <span key={kind}>{BADGES[kind] ?? kind}</span>)}</p>
        </>
      )}
      <h2>Recent spoken answers</h2>
      {data.answers.length === 0 && <p className="note">Your scores will appear here after your first spoken answer.</p>}
      <ul className="bars">
        {data.answers.map((answer) => (
          <li key={answer.at}>
            <div className="bar"><span style={{ width: `${answer.score}%` }} /><strong>{answer.score}</strong></div>
            <p>
              {answer.prompt}{" "}
              <small>{new Date(answer.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</small>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
