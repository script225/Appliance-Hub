"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ScanBarcode, Camera, Keyboard, Loader2, CheckCircle2, AlertTriangle, ArrowRight, Search, Info } from "lucide-react";
import { api } from "@/lib/api-client";

type Mode = "barcode" | "photo" | "typed";

interface Candidate {
  appliance_id: string; name: string; model: string | null; category: string; image_url: string | null; color: string | null;
  match: "exact" | "confusable" | "partial"; matched_code: string; differing_positions: number[];
}
interface Resolution {
  resolution_id: string; input: string; outcome: "exact" | "needs_confirmation" | "not_found";
  confirmed: Candidate | null; candidates: Candidate[]; message: string;
}

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

/** Shows the model code with characters that differ from what was read highlighted. */
function Code({ code, positions }: { code: string; positions: number[] }) {
  const norm = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (
    <span className="font-mono tracking-wider">
      {norm.split("").map((ch, i) => (
        <span key={i} style={positions.includes(i) ? { background: "#FEF3C7", color: "#B45309", borderRadius: 3, padding: "0 1px", fontWeight: 700 } : undefined}>{ch}</span>
      ))}
    </span>
  );
}

function IdentifyInner() {
  const router = useRouter();
  const brand = useSearchParams().get("brand");
  const [mode, setMode] = useState<Mode>("typed");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Resolution | null>(null);
  const [labelRead, setLabelRead] = useState<{ model: string | null; serial: string | null; uncertain_characters: string[] } | null>(null);
  const [edited, setEdited] = useState(false);
  const [scanSupported, setScanSupported] = useState(false);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => { setScanSupported(typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices); }, []);
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  const resolve = async (q: string, method: "typed" | "barcode") => {
    setBusy(true);
    setError(null);
    try {
      setResult(unwrap<Resolution>(await api.journey.resolve(q, method, brand)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't look that up");
    } finally {
      setBusy(false);
    }
  };

  const onPhoto = async (file: File) => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = unwrap<any>(await api.journey.resolvePhoto(file, brand));
      setLabelRead(r.read);
      if (r.read?.model) setText(r.read.model);
      if (r.resolution) setResult(r.resolution);
      else setError(r.message ?? "We couldn't read the label");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read the photo");
    } finally {
      setBusy(false);
    }
  };

  const startScan = async () => {
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setScanning(true);
      await new Promise((r) => setTimeout(r, 50));
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      const detector = new (window as any).BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code"] });
      const tick = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length) {
            const raw = String(codes[0].rawValue);
            stopScan();
            // A Scana QR goes straight to its product
            const qr = raw.match(/\/chat\/([0-9a-f-]{36})/i);
            if (qr) { router.push(`/chat/${qr[1]}`); return; }
            setText(raw);
            await resolve(raw, "barcode");
            return;
          }
        } catch { /* keep trying */ }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch {
      setScanning(false);
      setError("We couldn't open the camera. Allow camera access, or photograph the label instead.");
    }
  };

  const stopScan = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  const choose = async (c: Candidate) => {
    if (!result) return;
    setBusy(true);
    try {
      await api.journey.confirm(result.resolution_id, c.appliance_id, edited);
    } catch { /* confirmation is best-effort metrics */ }
    router.push(`/chat/${c.appliance_id}`);
  };

  const tabs: Array<{ key: Mode; label: string; icon: typeof Search; hidden?: boolean }> = [
    { key: "barcode", label: "Scan barcode", icon: ScanBarcode, hidden: !scanSupported },
    { key: "photo", label: "Photo of label", icon: Camera },
    { key: "typed", label: "Type model", icon: Keyboard },
  ];

  return (
    <main className="min-h-dvh px-4 py-10" style={{ backgroundColor: "#F7F5FF", fontFamily: "var(--font-sans)" }}>
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/scana-logo.svg" alt="Scana" className="w-12 h-12 mx-auto mb-3" />
          <h1 className="text-2xl font-bold" style={{ color: "#1E1B4B" }}>Which appliance do you have?</h1>
          <p className="text-sm mt-1" style={{ color: "#5B5B7E" }}>We match your exact model so the help you get is for your machine — not a similar one.</p>
        </div>

        <div className="flex gap-1 p-1 rounded-2xl mb-4" style={{ backgroundColor: "#FFFFFF", border: "1px solid #EDE9FE" }}>
          {tabs.filter((t) => !t.hidden).map((t) => (
            <button key={t.key} type="button" onClick={() => { setMode(t.key); setError(null); stopScan(); }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ background: mode === t.key ? "var(--scana-gradient)" : "transparent", color: mode === t.key ? "#FFFFFF" : "#5B5B7E" }}>
              <t.icon size={15} /> {t.label}
            </button>
          ))}
        </div>

        <div className="rounded-3xl p-5" style={{ backgroundColor: "#FFFFFF", border: "1px solid #EDE9FE", boxShadow: "0 8px 30px rgba(99,102,241,0.08)" }}>
          {mode === "barcode" && (
            scanning ? (
              <div className="space-y-3">
                <video ref={videoRef} playsInline muted className="w-full rounded-2xl aspect-[4/3] object-cover bg-black" />
                <p className="text-xs text-center" style={{ color: "#5B5B7E" }}>Point at the barcode on the box or the appliance</p>
                <button type="button" onClick={stopScan} className="w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer" style={{ border: "1px solid #EDE9FE", color: "#5B5B7E" }}>Cancel</button>
              </div>
            ) : (
              <button type="button" onClick={startScan} className="w-full py-10 rounded-2xl flex flex-col items-center gap-2 cursor-pointer" style={{ border: "2px dashed #C7D2FE" }}>
                <ScanBarcode size={32} color="#6366F1" />
                <span className="text-sm font-semibold" style={{ color: "#1E1B4B" }}>Open camera</span>
              </button>
            )
          )}

          {mode === "photo" && (
            <label className="w-full py-10 rounded-2xl flex flex-col items-center gap-2 cursor-pointer" style={{ border: "2px dashed #C7D2FE" }}>
              {busy ? <Loader2 size={32} className="animate-spin" color="#6366F1" /> : <Camera size={32} color="#6366F1" />}
              <span className="text-sm font-semibold" style={{ color: "#1E1B4B" }}>{busy ? "Reading the label…" : "Take or choose a photo of the model label"}</span>
              <span className="text-xs px-6 text-center" style={{ color: "#8A909E" }}>Usually inside the door, on the back or under the lid. Fill the frame and avoid glare.</span>
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onPhoto(f); }} />
            </label>
          )}

          {mode === "typed" && (
            <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) resolve(text, "typed"); }} className="flex gap-2">
              <input value={text} onChange={(e) => { setText(e.target.value); if (result) setEdited(true); }}
                placeholder="Model number, e.g. WF45T6000AW"
                className="flex-1 px-4 py-3 rounded-xl text-sm outline-none font-mono focus:ring-2 focus:ring-indigo-200"
                style={{ border: "1px solid #EDE9FE", color: "#1E1B4B" }} />
              <button type="submit" disabled={busy || text.trim().length < 3}
                className="px-4 rounded-xl text-white font-semibold disabled:opacity-50 cursor-pointer" style={{ background: "var(--scana-gradient)" }}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              </button>
            </form>
          )}

          {labelRead && (
            <div className="mt-4 rounded-xl p-3 text-xs" style={{ backgroundColor: "#F7F5FF", color: "#5B5B7E" }}>
              <p>We read: <b className="font-mono" style={{ color: "#1E1B4B" }}>{labelRead.model ?? "—"}</b>{labelRead.serial ? <> · serial <span className="font-mono">{labelRead.serial}</span></> : null}</p>
              {labelRead.uncertain_characters.length > 0 && (
                <p className="mt-1 flex items-start gap-1" style={{ color: "#B45309" }}>
                  <AlertTriangle size={12} className="shrink-0 mt-0.5" /> Not sure about: {labelRead.uncertain_characters.join("; ")}. Please check against your label.
                </p>
              )}
              <button type="button" onClick={() => { setMode("typed"); setEdited(true); }} className="mt-2 font-semibold cursor-pointer" style={{ color: "#6366F1" }}>Edit the model number</button>
            </div>
          )}

          {error && <p className="mt-4 text-sm rounded-xl p-3" style={{ backgroundColor: "#FEF2F2", color: "#B91C1C" }}>{error}</p>}
        </div>

        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-3">
            <p className="text-sm flex items-start gap-2 px-1" style={{ color: result.outcome === "exact" ? "#047857" : result.outcome === "not_found" ? "#B91C1C" : "#B45309" }}>
              {result.outcome === "exact" ? <CheckCircle2 size={16} className="shrink-0 mt-0.5" /> : <Info size={16} className="shrink-0 mt-0.5" />}
              {result.message}
            </p>
            {result.candidates.map((c) => (
              <button key={c.appliance_id} type="button" onClick={() => choose(c)} disabled={busy}
                className="w-full flex items-center gap-3 p-3 rounded-2xl text-left cursor-pointer transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: "#FFFFFF", border: `1px solid ${c.match === "exact" ? "#A7F3D0" : "#EDE9FE"}` }}>
                {c.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image_url} alt="" className="w-14 h-14 rounded-xl object-cover" />
                ) : <span className="w-14 h-14 rounded-xl" style={{ background: `linear-gradient(135deg, ${c.color ?? "#6366F1"}33, ${c.color ?? "#6366F1"}11)` }} />}
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold truncate" style={{ color: "#1E1B4B" }}>{c.name}</span>
                  <span className="block text-xs mt-0.5" style={{ color: "#5B5B7E" }}>
                    <Code code={c.matched_code} positions={c.differing_positions} /> · {c.category}
                  </span>
                  {c.match !== "exact" && (
                    <span className="block text-[11px] mt-0.5" style={{ color: "#B45309" }}>
                      {c.match === "confusable" ? "Differs only in look-alike characters — check your label" : "Similar model (regional or colour variant)"}
                    </span>
                  )}
                </span>
                <ArrowRight size={16} color="#6366F1" />
              </button>
            ))}
            {result.outcome !== "exact" && (
              <p className="text-xs text-center" style={{ color: "#8A909E" }}>None of these? Check the model on your label and try again — we won&apos;t guess.</p>
            )}
          </motion.div>
        )}
      </div>
    </main>
  );
}

export default function IdentifyPage() {
  return (
    <Suspense fallback={null}>
      <IdentifyInner />
    </Suspense>
  );
}
