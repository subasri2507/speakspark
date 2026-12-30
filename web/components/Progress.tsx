"use client";

import { useEffect, useState } from "react";
import { api, messageOf } from "@/lib/api";

type Data = {
  level: string;
  streak: number;
  best_streak: number;
  answers: { score: number; wpm: number | null; prompt: string; at: string }[];
};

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
