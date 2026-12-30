"use client";

import { useState } from "react";
import type { Spoken } from "@/lib/api";
import { canListen } from "@/lib/speech";
import { Recorder } from "./Recorder";

/** Collects one answer, spoken or typed, and lets the student check it before sending. */
export function AnswerBox({
  onSend,
  busy,
  silent,
  minWords,
  sendLabel = "Send answer",
}: {
  onSend: (answer: Spoken) => void;
  busy: boolean;
  silent: boolean;
  minWords: number;
  sendLabel?: string;
}) {
  const [spoken, setSpoken] = useState<{ text: string; seconds: number } | null>(null);
  const [typed, setTyped] = useState("");

  if (silent) {
    const count = typed.trim() ? typed.trim().split(/\s+/).length : 0;
    return (
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          onSend({ transcript: typed.trim(), mode: "text" });
        }}
      >
        <label htmlFor="typed">Type your answer in English</label>
        <textarea
          id="typed"
          rows={4}
          maxLength={2000}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <div className="row">
          <button disabled={busy || !count}>{busy ? "Checking…" : sendLabel}</button>
          <span className="note">{count} of at least {minWords} words</span>
        </div>
      </form>
    );
  }

  if (!canListen())
    return (
      <p className="note">
        This browser cannot turn speech into text. Use Chrome, Edge or Safari to speak your answer.
      </p>
    );

  if (!spoken)
    return (
      <>
        <Recorder onDone={(text, seconds) => setSpoken({ text, seconds })} />
        <p className="note">Speak at least {minWords} words, for up to 60 seconds.</p>
      </>
    );

  return (
    <div className="stack">
      <p className="heard">{spoken.text}</p>
      <div className="row">
        <button
          disabled={busy}
          onClick={() =>
            onSend({ transcript: spoken.text.slice(0, 2000), duration_sec: spoken.seconds, mode: "voice" })
          }
        >
          {busy ? "Checking…" : sendLabel}
        </button>
        <button className="plain" disabled={busy} onClick={() => setSpoken(null)}>
          Record again
        </button>
      </div>
    </div>
  );
}
