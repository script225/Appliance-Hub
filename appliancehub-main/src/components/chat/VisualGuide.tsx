"use client";
import { useState, type ComponentType } from "react";
import {
  Power, Plug, Droplets, ArrowDownToLine, Filter, SprayCan, DoorOpen, Wrench, Hammer,
  Settings2, MonitorSmartphone, Timer, Thermometer, Ruler, Waves, CheckCircle2,
  AlertTriangle, Search, Phone, ListChecks, ZoomIn, Check,
} from "lucide-react";

export interface VisualGuideStep {
  title: string;
  detail?: string;
  icon?: string;
  page?: number;
  caution?: string;
  /** Added by the backend: the cited manual page rendered as an image */
  page_image?: string;
}
export interface VisualGuideData { title?: string; steps: VisualGuideStep[]; }

const ICONS: Record<string, ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  power: Power, plug: Plug, water: Droplets, drain: ArrowDownToLine, filter: Filter, clean: SprayCan,
  door: DoorOpen, screw: Wrench, tool: Hammer, settings: Settings2, display: MonitorSmartphone,
  timer: Timer, temperature: Thermometer, level: Ruler, hose: Waves, check: CheckCircle2,
  warning: AlertTriangle, search: Search, phone: Phone,
};

/** Parse the JSON inside a ```visual-guide block; null when the model wrote something unusable. */
export function parseVisualGuide(raw: string): VisualGuideData | null {
  try {
    const data = JSON.parse(raw);
    const steps = Array.isArray(data?.steps)
      ? (data.steps as VisualGuideStep[]).filter((s) => s && typeof s.title === "string" && s.title.trim())
      : [];
    return steps.length ? { title: typeof data.title === "string" ? data.title : undefined, steps } : null;
  } catch {
    return null;
  }
}

interface Props {
  guide: VisualGuideData;
  brand: string;
  text: string;
  muted: string;
  border: string;
  onImage?: (url: string) => void;
}

/** Step-by-step illustrated cards: number + pictogram, instruction, and the manual page it comes from. */
export default function VisualGuide({ guide, brand, text, muted, border, onImage }: Props) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const [failed, setFailed] = useState<Set<number>>(new Set());
  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  const total = guide.steps.length;

  return (
    <div className="mt-2 rounded-2xl overflow-hidden" style={{ border: `1px solid ${border}`, background: "#fff" }}>
      <div className="px-4 py-3 flex items-center gap-2" style={{ background: `${brand}0f`, borderBottom: `1px solid ${border}` }}>
        <ListChecks size={15} color={brand} />
        <p className="text-[13px] font-bold flex-1 min-w-0 truncate" style={{ color: text }}>
          {guide.title || "Step-by-step guide"}
        </p>
        <span className="text-[11px] font-semibold shrink-0" style={{ color: muted }}>{done.size}/{total} done</span>
      </div>
      <div className="h-1" style={{ background: `${brand}14` }}>
        <div className="h-full transition-all duration-300" style={{ width: `${(done.size / total) * 100}%`, background: brand }} />
      </div>

      <ol className="p-3 space-y-0">
        {guide.steps.map((step, i) => {
          const Icon = ICONS[step.icon ?? ""] ?? Wrench;
          const isDone = done.has(i);
          const showPage = step.page_image && !failed.has(i);
          return (
            <li key={i} className="flex gap-3">
              {/* Pictogram column with the connector line between steps */}
              <div className="flex flex-col items-center shrink-0">
                <div className="relative w-16 h-16 rounded-2xl flex items-center justify-center"
                  style={{
                    background: isDone ? "#05966914" : `linear-gradient(145deg, ${brand}1f, ${brand}0a)`,
                    border: `1px solid ${isDone ? "#05966940" : `${brand}33`}`,
                  }}>
                  <Icon size={28} color={isDone ? "#059669" : brand} strokeWidth={1.8} />
                  <span className="absolute -top-1.5 -left-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                    style={{ background: isDone ? "#059669" : brand, boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}>
                    {isDone ? <Check size={12} strokeWidth={3} /> : i + 1}
                  </span>
                </div>
                {i < total - 1 && <div className="w-0.5 flex-1 min-h-4 my-1 rounded-full" style={{ background: `${brand}26` }} />}
              </div>

              <div className="flex-1 min-w-0 pb-4">
                <div className="flex items-start gap-2">
                  <p className="text-[13.5px] font-bold leading-snug flex-1" style={{ color: text, textDecoration: isDone ? "line-through" : undefined, opacity: isDone ? 0.6 : 1 }}>
                    {step.title}
                  </p>
                  <button onClick={() => toggle(i)} aria-pressed={isDone}
                    className="shrink-0 text-[10.5px] font-semibold px-2 py-0.5 rounded-full"
                    style={isDone
                      ? { background: "#05966914", color: "#059669", border: "1px solid #05966933" }
                      : { background: "transparent", color: muted, border: `1px solid ${border}` }}>
                    {isDone ? "Done" : "Mark done"}
                  </button>
                </div>
                {step.detail && <p className="text-[12.5px] leading-relaxed mt-0.5" style={{ color: muted }}>{step.detail}</p>}
                {step.caution && (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] font-medium px-2 py-1 rounded-lg"
                    style={{ background: "rgba(217,119,6,0.09)", color: "#b45309" }}>
                    <AlertTriangle size={12} className="mt-0.5 shrink-0" />{step.caution}
                  </p>
                )}
                {showPage ? (
                  <button onClick={() => onImage?.(step.page_image!)}
                    className="mt-2 group relative block rounded-xl overflow-hidden text-left"
                    style={{ border: `1px solid ${border}`, maxWidth: 220 }}>
                    <img src={step.page_image} alt={`Manual page ${step.page}`} loading="lazy"
                      className="block w-full object-cover object-top" style={{ maxHeight: 150 }}
                      onError={() => setFailed((prev) => new Set(prev).add(i))} />
                    <span className="absolute bottom-0 inset-x-0 flex items-center justify-between px-2 py-1 text-[10.5px] font-semibold text-white"
                      style={{ background: "linear-gradient(transparent, rgba(15,23,42,0.75))" }}>
                      Manual p. {step.page}<ZoomIn size={11} />
                    </span>
                  </button>
                ) : step.page ? (
                  <p className="mt-1 text-[10.5px] font-semibold" style={{ color: brand }}>Manual p. {step.page}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
