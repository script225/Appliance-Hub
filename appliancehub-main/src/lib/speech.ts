/**
 * Browser speech helpers for voice calls with the assistant.
 * Uses the Web Speech API — free and on-device/browser-provided, no server
 * cost. Recognition works in Chrome, Edge, Safari (incl. iOS 14.5+);
 * speech output works in all modern browsers.
 */

export const VOICE_LANGUAGES = [
  { code: "auto", label: "Auto" },
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "हिन्दी" },
  { code: "en-US", label: "English (US)" },
] as const;

export function resolveLang(code: string): string {
  if (code !== "auto") return code;
  return typeof navigator !== "undefined" ? navigator.language || "en-IN" : "en-IN";
}

export function recognitionSupported(): boolean {
  return typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function synthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Turn a markdown answer into something natural to say out loud: no
 * flowcharts, code, links, tables or formatting symbols. Long answers are
 * cut at a sentence boundary with a pointer to the chat.
 */
export function toSpeakable(markdown: string, maxChars = 900): string {
  let t = markdown
    .replace(/```[\s\S]*?```/g, " ")                       // code / mermaid blocks
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")                 // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")               // links → their text
    .replace(/https?:\/\/\S+/g, " ")                       // bare URLs
    .replace(/^\s*\|.*\|\s*$/gm, " ")                      // tables
    .replace(/^#{1,6}\s*/gm, "")                           // headings
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[*_`>#~]/g, "")
    .replace(/^\s*[-•]\s+/gm, "")                          // bullets
    .replace(/^\s*(\d+)[.)]\s+/gm, "Step $1. ")             // numbered steps
    .replace(/\bp\.\s?(\d+)/gi, "page $1")                  // "p. 24" → "page 24"
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "") // emoji
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/\s+([.,!?])/g, "$1")                         // space left before punctuation
    .replace(/\.\s*\./g, ".")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (t.length > maxChars) {
    const cut = t.slice(0, maxChars);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
    t = `${cut.slice(0, end > 200 ? end + 1 : maxChars)} I've put the full details in the chat.`;
  }
  return t;
}

/** Sentence-sized chunks — Chrome stops long utterances after ~15 seconds. */
function chunks(text: string): string[] {
  const parts = text.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/g) ?? [text];
  const out: string[] = [];
  let buf = "";
  for (const p of parts) {
    if ((buf + p).length > 220 && buf) { out.push(buf.trim()); buf = ""; }
    buf += p;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.split("-")[0];
  // Prefer natural/online voices for the exact locale, then the language, then anything
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang === lang ? 4 : v.lang.startsWith(base) ? 2 : 0) + (/natural|neural|google|online|premium|enhanced/i.test(v.name) ? 1 : 0);
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}

let speakToken = 0;

/** Speak text; resolves when finished or cancelled. */
export function speak(text: string, lang: string): Promise<void> {
  if (!synthesisSupported() || !text.trim()) return Promise.resolve();
  const synth = window.speechSynthesis;
  synth.cancel();
  const token = ++speakToken;
  const voice = pickVoice(lang);
  return new Promise((resolve) => {
    const queue = chunks(text);
    const next = () => {
      if (token !== speakToken || !queue.length) return resolve();
      const u = new SpeechSynthesisUtterance(queue.shift()!);
      u.lang = voice?.lang ?? lang;
      if (voice) u.voice = voice;
      u.rate = 1.02;
      u.onend = next;
      u.onerror = () => resolve();
      synth.speak(u);
    };
    next();
  });
}

export function stopSpeaking() {
  speakToken++;
  if (synthesisSupported()) window.speechSynthesis.cancel();
}

/**
 * iOS/Safari only allow speech after a user gesture. Call this inside the
 * tap that starts a call so later replies can be spoken.
 */
export function unlockSpeech() {
  if (!synthesisSupported()) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  window.speechSynthesis.speak(u);
  window.speechSynthesis.getVoices(); // warm the voice list (loads async in Chrome)
}
