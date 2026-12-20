"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ScanLine, FileSearch, Sparkles, ShieldCheck, CheckCircle2, AlertTriangle,
  PencilLine, RefreshCw, Loader2, ChevronDown, Wrench, ListChecks, Hash,
  Gauge, CalendarClock, ShieldAlert, BadgeCheck, HelpCircle,
} from "lucide-react";
import { api } from "@/lib/api-client";
import { ScanaMascot } from "@/components/ui/scana-mascot";

type Verification = {
  status: "verified" | "corrected" | "unverified";
  evidence: string | null;
  note: string | null;
  facts_total: number;
  facts_found: number;
};
type Item = { id: string; type: string; data: Record<string, any>; pages: number[]; verification: Verification };
type DocKnowledge = {
  document_id: string;
  document_name: string;
  status: "pending" | "scanning" | "ocr" | "generating" | "verifying" | "ready" | "failed";
  stage_detail: string | null;
  error: string | null;
  page_count: number;
  summary: string | null;
  stats: Record<string, number> | null;
  items: Item[];
};

const STEPS = [
  { key: "scanning",   label: "AI scan",      icon: ScanLine },
  { key: "ocr",        label: "OCR read",     icon: FileSearch },
  { key: "generating", label: "Generate",     icon: Sparkles },
  { key: "verifying",  label: "Cross-verify", icon: ShieldCheck },
] as const;
const ORDER = ["pending", "scanning", "ocr", "generating", "verifying", "ready"];

const TYPES: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  procedure:       { label: "Instructions",    icon: ListChecks,    color: "#4F46E5", bg: "#EEF2FF" },
  troubleshooting: { label: "Troubleshooting", icon: Wrench,        color: "#DB2777", bg: "#FCE7F3" },
  error_code:      { label: "Error codes",     icon: Hash,          color: "#D97706", bg: "#FEF3C7" },
  maintenance:     { label: "Maintenance",     icon: CalendarClock, color: "#0D9488", bg: "#CCFBF1" },
  safety:          { label: "Safety",          icon: ShieldAlert,   color: "#DC2626", bg: "#FEE2E2" },
  spec:            { label: "Specifications",  icon: Gauge,         color: "#9333EA", bg: "#F3E8FF" },
  warranty:        { label: "Warranty",        icon: BadgeCheck,    color: "#0891B2", bg: "#CFFAFE" },
  faq:             { label: "FAQs",            icon: HelpCircle,    color: "#475569", bg: "#F1F5F9" },
};

const BADGE = {
  verified:   { label: "Verified",   icon: CheckCircle2,  color: "#059669", bg: "#D1FAE5" },
  corrected:  { label: "Corrected",  icon: PencilLine,    color: "#2563EB", bg: "#DBEAFE" },
  unverified: { label: "Unverified", icon: AlertTriangle, color: "#B45309", bg: "#FEF3C7" },
} as const;

const IN_PROGRESS = new Set(["pending", "scanning", "ocr", "generating", "verifying"]);

export function KnowledgePanel({ applianceId, refreshKey }: { applianceId: string; refreshKey?: number }) {
  const [docs, setDocs] = useState<DocKnowledge[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "verified" | "review">("all");
  const [rebuilding, setRebuilding] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res: any = await api.appliances.getKnowledge(applianceId);
      const list = Array.isArray(res) ? res : res?.data;
      setDocs(Array.isArray(list) ? list : []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load AI knowledge");
    }
  }, [applianceId]);

  useEffect(() => { void load(); }, [load, refreshKey]);

  // Poll while any document is still being processed
  useEffect(() => {
    if (!docs?.some((d) => IN_PROGRESS.has(d.status))) return;
    const t = setInterval(() => void load(), 4000);
    return () => clearInterval(t);
  }, [docs, load]);

  const rebuild = async (documentId: string) => {
    setRebuilding(documentId);
    try {
      await api.appliances.rebuildKnowledge(applianceId, documentId);
      await load();
    } finally {
      setRebuilding(null);
    }
  };

  if (error) {
    return <p className="text-sm" style={{ color: "var(--color-danger)" }}>{error}</p>;
  }
  if (!docs) {
    return (
      <div className="flex items-center gap-2 text-sm" style={{ color: "var(--color-muted)" }}>
        <Loader2 size={16} className="animate-spin" /> Loading AI knowledge…
      </div>
    );
  }
  if (!docs.length) {
    return (
      <div className="rounded-2xl p-8 text-center" style={{ background: "var(--color-card)", border: "1px dashed var(--color-border-strong)" }}>
        <div className="flex justify-center mb-3"><ScanaMascot size={64} animated /></div>
        <p className="font-semibold" style={{ color: "var(--color-text)" }}>No manuals yet</p>
        <p className="text-sm mt-1" style={{ color: "var(--color-muted)" }}>
          Upload a PDF in the Documents tab. Scana will scan it, OCR every page, write step-by-step guides and
          cross-check each one against the OCR text.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "verified", "review"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
            style={{
              background: filter === f ? "var(--color-primary)" : "var(--color-card)",
              color: filter === f ? "#fff" : "var(--color-sub)",
              border: "1px solid var(--color-border)",
            }}
          >
            {f === "all" ? "All items" : f === "verified" ? "Shown to customers" : "Needs review"}
          </button>
        ))}
      </div>

      {docs.map((doc) => (
        <DocCard key={doc.document_id} doc={doc} filter={filter} rebuilding={rebuilding === doc.document_id} onRebuild={() => rebuild(doc.document_id)} />
      ))}
    </div>
  );
}

function DocCard({ doc, filter, rebuilding, onRebuild }: { doc: DocKnowledge; filter: "all" | "verified" | "review"; rebuilding: boolean; onRebuild: () => void }) {
  const stepIndex = ORDER.indexOf(doc.status);
  const busy = IN_PROGRESS.has(doc.status);
  const items = doc.items.filter((i) =>
    filter === "all" ? true : filter === "verified" ? i.verification.status !== "unverified" : i.verification.status === "unverified",
  );
  const groups = Object.keys(TYPES)
    .map((t) => ({ type: t, items: items.filter((i) => i.type === t) }))
    .filter((g) => g.items.length);

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
      {/* Header */}
      <div className="p-5" style={{ background: "linear-gradient(135deg, #EEF2FF 0%, #FCE7F3 60%, #FEF3C7 100%)" }}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ScanaMascot size={40} animated={busy} frame={false} />
            <div className="min-w-0">
              <p className="font-semibold truncate" style={{ color: "#1E1B4B" }}>{doc.document_name}</p>
              <p className="text-xs" style={{ color: "#5B5B7E" }}>
                {doc.page_count ? `${doc.page_count} pages · ` : ""}{doc.stage_detail ?? ""}
              </p>
            </div>
          </div>
          <button
            onClick={onRebuild}
            disabled={busy || rebuilding}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold disabled:opacity-50"
            style={{ background: "#fff", color: "#4F46E5", border: "1px solid #C7D2FE" }}
          >
            <RefreshCw size={12} className={rebuilding ? "animate-spin" : ""} /> Rebuild
          </button>
        </div>

        {/* Pipeline stepper */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => {
            const idx = ORDER.indexOf(s.key);
            const done = doc.status === "ready" || stepIndex > idx;
            const active = doc.status === s.key;
            const failedHere = doc.status === "failed";
            const Icon = s.icon;
            return (
              <div
                key={s.key}
                className="rounded-xl px-2 py-2 flex items-center gap-2 text-xs font-semibold"
                style={{
                  background: done ? "#4F46E5" : active ? "#fff" : "rgba(255,255,255,0.55)",
                  color: done ? "#fff" : active ? "#4F46E5" : failedHere ? "#B45309" : "#8A909E",
                  border: active ? "1px solid #A5B4FC" : "1px solid transparent",
                }}
              >
                {active ? <Loader2 size={14} className="animate-spin" /> : done ? <CheckCircle2 size={14} /> : <Icon size={14} />}
                <span className="truncate">{s.label}</span>
              </div>
            );
          })}
        </div>

        {doc.status === "failed" && doc.error && (
          <p className="mt-3 text-xs rounded-lg px-3 py-2" style={{ background: "#FEF3C7", color: "#92400E" }}>
            {doc.error}
          </p>
        )}

        {doc.stats && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            <Pill {...BADGE.verified} text={`${doc.stats.verified ?? 0} verified`} />
            <Pill {...BADGE.corrected} text={`${doc.stats.corrected ?? 0} corrected`} />
            <Pill {...BADGE.unverified} text={`${doc.stats.unverified ?? 0} need review`} />
          </div>
        )}
      </div>

      {doc.summary && (
        <p className="px-5 pt-4 text-sm" style={{ color: "var(--color-sub)" }}>{doc.summary}</p>
      )}

      <div className="p-5 space-y-5">
        {doc.status === "ready" && !groups.length && (
          <p className="text-sm" style={{ color: "var(--color-muted)" }}>No items match this filter.</p>
        )}
        {groups.map((g) => {
          const t = TYPES[g.type];
          const Icon = t.icon;
          return (
            <div key={g.type}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-lg inline-flex items-center justify-center" style={{ background: t.bg, color: t.color }}>
                  <Icon size={15} strokeWidth={2} />
                </span>
                <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{t.label}</p>
                <span className="text-xs" style={{ color: "var(--color-muted)" }}>{g.items.length}</span>
              </div>
              <div className="space-y-2">
                {g.items.map((item) => <ItemCard key={item.id} item={item} />)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Pill({ color, bg, text }: { color: string; bg: string; text: string }) {
  return <span className="px-2.5 py-1 rounded-full" style={{ color, background: bg }}>{text}</span>;
}

function ItemCard({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  const b = BADGE[item.verification.status];
  const BIcon = b.icon;
  const d = item.data;

  return (
    <div className="rounded-xl p-3" style={{ border: "1px solid var(--color-border)", background: item.verification.status === "unverified" ? "#FFFBEB" : "var(--color-card)" }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-sm" style={{ color: "var(--color-text)" }}>
          <ItemBody type={item.type} d={d} />
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ color: b.color, background: b.bg }}>
            <BIcon size={12} /> {b.label}
          </span>
          {item.pages.length > 0 && (
            <span className="text-[11px]" style={{ color: "var(--color-muted)" }}>p. {item.pages.join(", ")}</span>
          )}
        </div>
      </div>
      {(item.verification.evidence || item.verification.note) && (
        <button onClick={() => setOpen(!open)} className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--color-primary)" }}>
          <ChevronDown size={12} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
          OCR evidence · {item.verification.facts_found}/{item.verification.facts_total} facts matched
        </button>
      )}
      {open && (
        <div className="mt-2 text-xs space-y-1" style={{ color: "var(--color-sub)" }}>
          {item.verification.evidence && (
            <p className="rounded-lg px-2 py-1.5 font-mono" style={{ background: "var(--color-surface)" }}>“{item.verification.evidence}”</p>
          )}
          {item.verification.note && <p>{item.verification.note}</p>}
        </div>
      )}
    </div>
  );
}

export function ItemBody({ type, d }: { type: string; d: Record<string, any> }) {
  const list = (xs: unknown) => (Array.isArray(xs) ? xs : []).map(String);
  switch (type) {
    case "procedure":
      return (
        <div>
          <p className="font-semibold">{d.title}</p>
          <ol className="list-decimal ml-5 mt-1 space-y-0.5">{list(d.steps).map((s, i) => <li key={i}>{s}</li>)}</ol>
          {list(d.warnings).length > 0 && (
            <p className="mt-1 text-xs" style={{ color: "#B91C1C" }}>⚠ {list(d.warnings).join(" · ")}</p>
          )}
        </div>
      );
    case "troubleshooting":
      return (
        <div>
          <p className="font-semibold">{d.problem}</p>
          {list(d.causes).length > 0 && <p className="text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>Possible causes: {list(d.causes).join("; ")}</p>}
          <ol className="list-decimal ml-5 mt-1 space-y-0.5">{list(d.steps).map((s, i) => <li key={i}>{s}</li>)}</ol>
        </div>
      );
    case "error_code":
      return (
        <p><span className="font-mono font-bold px-1.5 py-0.5 rounded" style={{ background: "#FEF3C7", color: "#92400E" }}>{d.code}</span> {d.meaning} — <span style={{ color: "var(--color-sub)" }}>{d.action}</span></p>
      );
    case "spec":
      return <p><span className="font-semibold">{d.name}:</span> {d.value}</p>;
    case "maintenance":
      return <p>{d.task} <span style={{ color: "var(--color-muted)" }}>· {d.frequency}</span></p>;
    case "faq":
      return (<div><p className="font-semibold">{d.question}</p><p className="mt-0.5">{d.answer}</p></div>);
    default:
      return <p>{d.text ?? JSON.stringify(d)}</p>;
  }
}
