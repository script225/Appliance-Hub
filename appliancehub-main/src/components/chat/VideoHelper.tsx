"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { X, Video, Square, RotateCcw, Send, Loader2, CameraOff } from "lucide-react";
import { buildClipPictures, captureFrame, type CapturedFrame, type ClipPictures } from "@/lib/video-frames";
import { recognitionSupported, resolveLang } from "@/lib/speech";

const MAX_SECONDS = 10;
const MIN_SECONDS = 2;
const CAPTURE_EVERY_MS = 500;

export interface VideoClip extends ClipPictures {
  note: string;
  durationSeconds: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSend: (clip: VideoClip) => void;
  accent: string;
}

type Phase = "starting" | "ready" | "recording" | "processing" | "review" | "error";

function cameraErrorMessage(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera access is blocked. Allow the camera for this site in your browser settings, then try again.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError") return "Your camera is being used by another app. Close it and try again.";
  return "The camera could not be started on this browser.";
}

/** Point the camera at the problem for up to 10 seconds; the customer checks the pictures before anything is sent. */
export function VideoHelper({ open, onClose, onSend, accent }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const framesRef = useRef<CapturedFrame[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<any>(null);
  const noteEditedRef = useRef(false);

  const [phase, setPhase] = useState<Phase>("starting");
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState("");
  const [noteEdited, setNoteEdited] = useState(false);
  const [clip, setClip] = useState<ClipPictures | null>(null);
  const [listening, setListening] = useState(false);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const stopTimers = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    setPhase("starting");
    setClip(null);
    setElapsed(0);
    framesRef.current = [];
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser can't use the camera here. Open the page over https in Chrome or Safari.");
      setPhase("error");
      return;
    }
    try {
      // Picture only: the words come from speech recognition or the note box
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setPhase("ready");
    } catch (err) {
      setError(cameraErrorMessage(err));
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setNote("");
    noteEditedRef.current = false;
    void startCamera();
    return () => {
      stopTimers();
      stopCamera();
    };
  }, [open, startCamera, stopCamera, stopTimers]);

  const startListening = () => {
    if (!recognitionSupported()) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    try {
      let lang = "auto";
      try { lang = localStorage.getItem("scana_voice_lang") || "auto"; } catch { /* private mode */ }
      const rec = new SR();
      rec.lang = resolveLang(lang);
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (e: any) => {
        if (noteEditedRef.current) return;
        setNote(Array.from(e.results).map((r: any) => r[0].transcript).join(""));
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false); // the note box still works
    }
  };

  const finishRecording = useCallback(async () => {
    stopTimers();
    setPhase("processing");
    const frames = framesRef.current;
    stopCamera();
    if (!frames.length) {
      setError("The camera didn't produce a picture. Please try again.");
      setPhase("error");
      return;
    }
    try {
      setClip(await buildClipPictures(frames));
      setPhase("review");
    } catch {
      setError("Those pictures couldn't be prepared. Please try again.");
      setPhase("error");
    }
  }, [stopCamera, stopTimers]);

  const startRecording = () => {
    const video = videoRef.current;
    if (!video) return;
    framesRef.current = [];
    noteEditedRef.current = false;
    setNoteEdited(false);
    setNote("");
    setElapsed(0);
    setPhase("recording");
    startListening();

    const startedAt = performance.now();
    let capturing = false;
    let lastCapture = -CAPTURE_EVERY_MS;
    let finished = false;
    timerRef.current = setInterval(() => {
      const ms = performance.now() - startedAt;
      setElapsed(ms / 1000);
      if (ms >= MAX_SECONDS * 1000) {
        if (!finished) { finished = true; void finishRecording(); }
        return;
      }
      if (capturing || ms - lastCapture < CAPTURE_EVERY_MS) return;
      capturing = true;
      lastCapture = ms;
      void captureFrame(video, ms / 1000).then((frame) => {
        if (frame) framesRef.current.push(frame);
        capturing = false;
      });
    }, 100);
  };

  const retake = () => {
    stopTimers();
    stopCamera();
    setNote("");
    noteEditedRef.current = false;
    void startCamera();
  };

  const submit = () => {
    if (!clip) return;
    onSend({ ...clip, note: note.trim(), durationSeconds: Math.round(elapsed) });
    onClose();
  };

  if (!open) return null;

  const showCamera = phase === "starting" || phase === "ready" || phase === "recording";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label="Show the problem on camera">
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <p className="text-sm font-semibold">Show me the problem</p>
        <button type="button" onClick={onClose} aria-label="Close camera"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 cursor-pointer">
          <X size={18} />
        </button>
      </div>

      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden">
        {/* Stays mounted so the stream survives phase changes */}
        <video ref={videoRef} playsInline muted autoPlay
          className={`w-full h-full object-contain ${showCamera ? "" : "hidden"}`} />

        {phase === "recording" && (
          <span className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 text-sm font-semibold tabular-nums">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            {Math.max(0, Math.ceil(MAX_SECONDS - elapsed))}s left
          </span>
        )}
        {phase === "starting" && <Loader2 size={28} className="absolute animate-spin" aria-label="Starting camera" />}
        {phase === "processing" && <Loader2 size={28} className="animate-spin" aria-label="Preparing pictures" />}

        {phase === "error" && (
          <div className="max-w-sm px-6 text-center">
            <CameraOff size={32} className="mx-auto mb-3 opacity-70" />
            <p className="text-sm leading-relaxed">{error}</p>
          </div>
        )}

        {phase === "review" && clip && (
          <div className="w-full h-full overflow-y-auto px-4 pb-2">
            <img src={clip.preview} alt="Pictures from your clip" className="mx-auto max-h-[52vh] max-w-full rounded-xl" />
            <label htmlFor="video-note" className="block text-xs font-semibold mt-3 mb-1.5 opacity-80">
              {note && !noteEdited ? "We heard this. Fix anything we got wrong:" : "What's the problem? (optional)"}
            </label>
            <textarea id="video-note" rows={2} value={note} maxLength={2000}
              onChange={(e) => { noteEditedRef.current = true; setNoteEdited(true); setNote(e.target.value); }}
              placeholder="e.g. It shows this code and water leaks from here"
              className="w-full rounded-xl px-3 py-2 text-sm bg-white/10 text-white placeholder:text-white/50 outline-none resize-none" />
          </div>
        )}
      </div>

      <div className="shrink-0 px-4 py-4 flex flex-col items-center gap-3">
        {phase === "ready" && (
          <>
            <p className="text-xs text-center opacity-80 max-w-sm">
              Point at the problem and say what&apos;s wrong. Only a few still pictures go to our AI, after you check them. Nothing is saved.
            </p>
            <button type="button" onClick={startRecording} aria-label="Start recording"
              className="w-16 h-16 rounded-full flex items-center justify-center cursor-pointer"
              style={{ background: accent, boxShadow: "0 0 0 4px rgba(255,255,255,0.3)" }}>
              <Video size={24} color="#fff" />
            </button>
          </>
        )}
        {phase === "recording" && (
          <>
            <p className="text-xs opacity-80">{listening ? "Listening: say what's wrong" : "Keep the problem in view"}</p>
            <button type="button" onClick={() => void finishRecording()} disabled={elapsed < MIN_SECONDS} aria-label="Stop recording"
              className="w-16 h-16 rounded-full flex items-center justify-center bg-red-600 cursor-pointer disabled:opacity-50"
              style={{ boxShadow: "0 0 0 4px rgba(255,255,255,0.3)" }}>
              <Square size={22} fill="#fff" color="#fff" />
            </button>
          </>
        )}
        {phase === "review" && (
          <div className="flex w-full max-w-sm gap-2">
            <button type="button" onClick={retake}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-white/10 text-sm font-semibold cursor-pointer">
              <RotateCcw size={15} /> Retake
            </button>
            <button type="button" onClick={submit}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ background: accent }}>
              <Send size={15} /> Send
            </button>
          </div>
        )}
        {phase === "error" && (
          <button type="button" onClick={retake}
            className="min-h-[44px] px-5 flex items-center justify-center gap-2 rounded-xl bg-white/10 text-sm font-semibold cursor-pointer">
            <RotateCcw size={15} /> Try again
          </button>
        )}
      </div>
    </div>
  );
}
