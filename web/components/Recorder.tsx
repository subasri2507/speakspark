"use client";

import { useEffect, useRef, useState } from "react";
import { hush, listen } from "@/lib/speech";

const LIMIT = 60;

/** Hold the button (or the space bar) to speak. */
export function Recorder({
  onDone,
  small,
}: {
  onDone: (text: string, seconds: number) => void;
  small?: boolean;
}) {
  const [state, setState] = useState<"idle" | "listening" | "finishing">("idle");
  const [text, setText] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState("");
  const session = useRef<{ stop: () => void; started: number; length: number } | null>(null);
  const alive = useRef(true);

  function finish() {
    const now = session.current;
    if (!now || now.length) return;
    now.length = Math.min(LIMIT, Math.max(1, Math.round((Date.now() - now.started) / 1000)));
    setState("finishing");
    now.stop();
  }

  function begin() {
    if (session.current) return;
    hush();
    setProblem("");
    setText("");
    setSeconds(0);
    const current = { stop: () => {}, started: Date.now(), length: 0 };
    session.current = current;
    setState("listening");
    current.stop = listen(setText, (said, why) => {
      session.current = null;
      if (!alive.current) return;
      setState("idle");
      if (said) onDone(said, current.length || 1);
      else setProblem(why ?? "I didn't hear anything. Hold the button while you speak.");
    });
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      session.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (state !== "listening") return;
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - (session.current?.started ?? Date.now())) / 1000);
      setSeconds(Math.min(passed, LIMIT));
      if (passed >= LIMIT) finish();
    }, 250);
    return () => clearInterval(timer);
  }, [state]);

  return (
    <div className={small ? "recorder small" : "recorder"}>
      <button
        type="button"
        className={`mic ${state}`}
        disabled={state === "finishing"}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          begin();
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) begin();
          }
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") finish();
        }}
        onBlur={finish}
      >
        {state === "listening"
          ? `Listening ${seconds}s`
          : state === "finishing"
            ? "One moment"
            : "Hold to speak"}
      </button>
      {state !== "idle" && text && <p className="live">{text}</p>}
      {problem && <p className="problem" role="alert">{problem}</p>}
    </div>
  );
}
