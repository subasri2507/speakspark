// The browser's own speech features: free, and no key is needed.

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (event: {
    results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
  }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
};

const engine = (): (new () => Recognition) | undefined => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, new () => Recognition>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export const canListen = () => Boolean(engine());

export function say(text: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  speech.voice =
    voices.find((voice) => voice.lang.replace("_", "-") === "en-IN") ??
    voices.find((voice) => voice.lang.startsWith("en")) ??
    null;
  speech.lang = speech.voice?.lang ?? "en-IN";
  speech.rate = 0.95;
  speechSynthesis.speak(speech);
}

export const hush = () => {
  if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
};

const PROBLEMS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in the browser's site settings, or open this page in Chrome or Edge.",
  "service-not-allowed": "Speech recognition is turned off in this browser.",
  "audio-capture": "No microphone was found.",
  network: "This browser could not reach its speech service. Open this page in Chrome or Edge, or type your answer.",
};

/** Starts listening. Call the returned function to stop; onDone then gets the full text. */
export function listen(
  onText: (text: string) => void,
  onDone: (text: string, problem?: string) => void,
): () => void {
  const recognition = new (engine()!)();
  recognition.lang = "en-IN";
  recognition.continuous = true;
  recognition.interimResults = true;

  let wanted = true;
  let problem: string | undefined;
  let earlier = ""; // text from before the browser paused by itself
  let current = "";
  const all = () => `${earlier} ${current}`.trim().replace(/\s+/g, " ");

  recognition.onresult = (event) => {
    current = Array.from(event.results, (result) => result[0].transcript).join(" ");
    onText(all());
  };
  recognition.onerror = (event) => {
    if (PROBLEMS[event.error]) {
      problem = PROBLEMS[event.error];
      wanted = false;
    }
  };
  recognition.onend = () => {
    earlier = all();
    current = "";
    if (wanted) recognition.start(); // it stops after a silence, but the button is still held
    else onDone(earlier, problem);
  };
  recognition.start();
  return () => {
    wanted = false;
    recognition.stop();
  };
}
