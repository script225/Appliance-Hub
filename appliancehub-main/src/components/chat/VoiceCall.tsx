"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PhoneOff, Mic, MicOff, Volume2, Hand } from "lucide-react";
import { VOICE_LANGUAGES, resolveLang, speak, stopSpeaking, toSpeakable, unlockSpeech } from "@/lib/speech";

type CallState = "connecting" | "listening" | "thinking" | "speaking" | "muted" | "error";

const LANG_KEY = "scana_voice_lang";

/**
 * Hands-free voice conversation with the assistant: listen → send → speak the
 * reply → listen again, like a phone call. Everything is also written to the
 * chat, so nothing said is lost when the call ends.
 */
export function VoiceCall({
  open, onClose, onUtterance, botName, productName, productImage, accent, greeting,
}: {
  open: boolean;
  onClose: () => void;
  /** Sends what the customer said; resolves with the assistant's reply text */
  onUtterance: (text: string) => Promise<string | null>;
  botName: string;
  productName?: string;
  productImage?: string | null;
  accent: string;
  greeting?: string;
}) {
  const [state, setState] = useState<CallState>("connecting");
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState("auto");
  const [seconds, setSeconds] = useState(0);
  const recRef = useRef<any>(null);
  const activeRef = useRef(false);
  const mutedRef = useRef(false);
  const langRef = useRef("auto");
  // Latest callback without restarting the call when the parent re-renders
  const utterRef = useRef(onUtterance);
  useEffect(() => { utterRef.current = onUtterance; }, [onUtterance]);
  const listenRef = useRef<() => void>(() => {});

  useEffect(() => {
    try { const saved = localStorage.getItem(LANG_KEY); if (saved) { setLang(saved); langRef.current = saved; } } catch { /* private mode */ }
  }, []);

  const stopListening = () => {
    try { recRef.current?.abort?.(); } catch { /* already stopped */ }
    recRef.current = null;
  };

  const listen = useCallback(() => {
    if (!activeRef.current || mutedRef.current) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setState("error"); setError("This browser can't listen. Try Chrome, Edge or Safari."); return; }
    stopListening();
    const rec = new SR();
    rec.lang = resolveLang(langRef.current);
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let finalText = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t; else interim += t;
      }
      setHeard((finalText + interim).trim());
    };
    rec.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        activeRef.current = false;
        setState("error");
        setError("Microphone access was blocked. Allow the microphone for this site and try again.");
      }
      // "no-speech" / "aborted" fall through to onend and simply listen again
    };
    rec.onend = async () => {
      if (recRef.current !== rec) return;
      recRef.current = null;
      if (!activeRef.current || mutedRef.current) return;
      const said = finalText.trim();
      if (!said) { listenRef.current(); return; }
      setState("thinking");
      const answer = await utterRef.current(said);
      if (!activeRef.current) return;
      if (!answer) {
        setReply("Sorry, something went wrong. Please say that again.");
        setState("speaking");
        await speak("Sorry, something went wrong. Please say that again.", resolveLang(langRef.current));
      } else {
        const spoken = toSpeakable(answer);
        setReply(spoken);
        setState("speaking");
        await speak(spoken, resolveLang(langRef.current));
      }
      if (activeRef.current && !mutedRef.current) { setHeard(""); setState("listening"); listenRef.current(); }
    };
    recRef.current = rec;
    try {
      rec.start();
      setState("listening");
    } catch {
      setTimeout(() => listenRef.current(), 300);
    }
  }, []);
  useEffect(() => { listenRef.current = listen; }, [listen]);

  // Start / end the call
  useEffect(() => {
    if (!open) return;
    activeRef.current = true;
    mutedRef.current = false;
    setHeard(""); setReply(""); setError(null); setSeconds(0); setState("connecting");
    const hello = greeting ?? `Hi, I'm ${botName}. Tell me what's going on with your ${productName ?? "appliance"}.`;
    (async () => {
      setReply(hello);
      setState("speaking");
      await speak(hello, resolveLang(langRef.current));
      if (activeRef.current) listen();
    })();
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      activeRef.current = false;
      clearInterval(timer);
      stopListening();
      stopSpeaking();
    };
  }, [open, botName, productName, greeting, listen]);

  const end = () => {
    activeRef.current = false;
    stopListening();
    stopSpeaking();
    onClose();
  };

  const toggleMute = () => {
    mutedRef.current = !mutedRef.current;
    if (mutedRef.current) { stopListening(); setState("muted"); }
    else { setState("listening"); listen(); }
  };

  /** Tap while it's speaking to cut in, like on a real call. */
  const interrupt = () => {
    if (state !== "speaking") return;
    stopSpeaking();
    setHeard("");
    listen();
  };

  const changeLang = (code: string) => {
    setLang(code);
    langRef.current = code;
    try { localStorage.setItem(LANG_KEY, code); } catch { /* ignore */ }
    if (state === "listening") listen();
  };

  const label: Record<CallState, string> = {
    connecting: "Connecting…", listening: "Listening…", thinking: "Thinking…",
    speaking: "Speaking — tap to interrupt", muted: "Microphone muted", error: "Can't use voice here",
  };
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 py-10 text-white"
          style={{ background: `radial-gradient(120% 80% at 50% 20%, ${accent}, #1E1B4B 75%)` }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          role="dialog" aria-label={`Voice call with ${botName}`}
        >
          {/* Top */}
          <div className="w-full max-w-md flex items-center justify-between text-sm">
            <span className="opacity-80 tabular-nums">{mm}:{ss}</span>
            <select value={lang} onChange={(e) => changeLang(e.target.value)}
              className="bg-white/15 rounded-full px-3 py-1.5 text-xs outline-none cursor-pointer" aria-label="Voice language">
              {VOICE_LANGUAGES.map((l) => <option key={l.code} value={l.code} className="text-black">{l.label}</option>)}
            </select>
          </div>

          {/* Centre orb */}
          <div className="flex flex-col items-center gap-6 w-full max-w-md">
            <p className="text-sm opacity-80">{productName ?? "Your appliance"}</p>
            <h2 className="text-2xl font-bold -mt-4">{botName}</h2>
            <button type="button" onClick={interrupt} aria-label="Interrupt" className="relative w-44 h-44 flex items-center justify-center cursor-pointer">
              {[0, 1, 2].map((i) => (
                <motion.span key={i} className="absolute inset-0 rounded-full border-2 border-white/30"
                  animate={state === "listening" || state === "speaking"
                    ? { scale: [1, 1.35 + i * 0.15], opacity: [0.6, 0] }
                    : { scale: 1, opacity: state === "thinking" ? 0.4 : 0.2 }}
                  transition={{ duration: state === "speaking" ? 1.2 : 1.8, repeat: Infinity, delay: i * 0.4, ease: "easeOut" }} />
              ))}
              <motion.span className="relative w-32 h-32 rounded-full overflow-hidden flex items-center justify-center bg-white/15 backdrop-blur"
                animate={state === "thinking" ? { rotate: 360 } : { rotate: 0 }}
                transition={state === "thinking" ? { duration: 3, repeat: Infinity, ease: "linear" } : {}}>
                {productImage
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={productImage} alt="" className="w-full h-full object-cover" />
                  : state === "speaking" ? <Volume2 size={40} /> : state === "muted" ? <MicOff size={40} /> : <Mic size={40} />}
              </motion.span>
            </button>
            <p className="text-sm font-semibold flex items-center gap-1.5">
              {state === "speaking" && <Hand size={14} />} {label[state]}
            </p>
            <div className="w-full min-h-[96px] text-center space-y-2">
              {heard && <p className="text-base font-medium">“{heard}”</p>}
              {!heard && reply && <p className="text-sm opacity-85 leading-relaxed line-clamp-4">{reply}</p>}
              {error && <p className="text-sm rounded-xl bg-white/15 px-4 py-3">{error}</p>}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-8">
            <button type="button" onClick={toggleMute} disabled={state === "error"}
              className="w-16 h-16 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/25 disabled:opacity-40 cursor-pointer"
              aria-label={state === "muted" ? "Unmute" : "Mute"}>
              {state === "muted" ? <MicOff size={24} /> : <Mic size={24} />}
            </button>
            <button type="button" onClick={end}
              className="w-20 h-20 rounded-full flex items-center justify-center cursor-pointer shadow-lg"
              style={{ backgroundColor: "#DC2626" }} aria-label="End call">
              <PhoneOff size={30} />
            </button>
            <span className="w-16 text-[11px] text-center opacity-70 leading-tight">Everything is saved in the chat</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { unlockSpeech };
