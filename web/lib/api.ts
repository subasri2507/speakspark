export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T = void>(path: string, method = "GET", body?: unknown): Promise<T> {
  let reply: Response;
  try {
    reply = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("No connection. Check your internet and try again.", 0);
  }
  if (reply.status === 204) return undefined as T;
  const data = await reply.json().catch(() => null);
  if (!reply.ok) {
    const detail = data?.detail;
    throw new ApiError(
      typeof detail === "string"
        ? detail
        : reply.status === 422
          ? "Please check what you entered."
          : "Something went wrong. Please try again.",
      reply.status,
    );
  }
  return data as T;
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

export type Me = {
  email: string;
  nickname: string;
  level: string | null;
  consented: boolean;
  needs_parent: boolean;
  challenge_times: string[];
  quiet_start: string;
  quiet_end: string;
  ai: boolean;
};

export type Challenge = {
  id: number;
  prompt: string;
  typed: boolean;
  tries_left: number;
  min_words: number;
};

export type ChallengeList = {
  speak: boolean;
  snoozes_left: number;
  skips_left: number;
  challenges: Challenge[];
};

export type Spoken = { transcript: string; duration_sec?: number; mode: "voice" | "text" };

export type Result =
  | {
      passed: true;
      score: number;
      grammar_fixes: { said: string; better: string }[];
      filler_count: number | null;
      wpm: number | null;
      tip: string;
      streak: number;
      needs_voice: boolean;
      ai: boolean;
    }
  | {
      passed: false;
      reason: "not_english" | "off_topic" | "too_short";
      tip: string;
      tries_left: number;
      sample?: string;
    };
