"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import {
  ClipboardCheck, CheckCircle2, AlertTriangle, Clock, UserCheck, Sparkles,
  Download, Copy, Check, Phone, Mail, ChevronRight, RefreshCw, Gauge, type LucideIcon,
} from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle, secondaryButton, secondaryButtonStyle } from "@/components/dashboard/page-header";
import {
  Panel, StatTile, StatGrid, SearchBox, FilterChips, StatusPill, Avatar,
  EmptyState, LoadingRows, Drawer, FieldLabel,
} from "@/components/dashboard/ui";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/hooks";
import { TeamCaseJourney } from "@/components/dashboard/journey-panels";

type Outcome = "open" | "resolved_by_ai" | "escalated" | "closed";

interface SupportCase {
  id: string;
  appliance_id: string;
  appliance_name: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  category: string;
  symptoms: string | null;
  error_codes: string[] | null;
  steps_tried: string[] | null;
  likely_causes: string[] | null;
  safety_flag: string | null;
  summary: string | null;
  completeness: number;
  outcome: Outcome;
  resolution_note: string | null;
  created_at: string;
}

const OUTCOME_META: Record<Outcome, { label: string; color: string; bg: string; icon: LucideIcon }> = {
  open:           { label: "Needs a person",  color: "#B45309", bg: "#FEF3C7", icon: Clock },
  escalated:      { label: "Escalated",       color: "#B91C1C", bg: "#FEE2E2", icon: AlertTriangle },
  resolved_by_ai: { label: "Fixed by AI",     color: "#047857", bg: "#D1FAE5", icon: Sparkles },
  closed:         { label: "Closed by team",  color: "#475569", bg: "#F1F5F9", icon: UserCheck },
};

const SAFETY_LABEL: Record<string, string> = {
  gas: "Gas smell",
  electrical: "Electrical hazard",
  water_electrical: "Water near electrics",
  fire_heat: "Fire / overheating",
  refrigerant: "Refrigerant leak",
  other: "Safety concern",
};

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

function timeAgo(value: string) {
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function completenessColor(n: number) {
  return n >= 80 ? "#059669" : n >= 50 ? "#D97706" : "#DC2626";
}

/** Plain-text brief a support agent can paste into a helpdesk ticket. */
function caseBrief(c: SupportCase) {
  return [
    `Case ${c.id.slice(0, 8).toUpperCase()} — ${c.appliance_name ?? "Appliance"}`,
    c.safety_flag ? `SAFETY: ${SAFETY_LABEL[c.safety_flag] ?? c.safety_flag}` : null,
    `Customer: ${[c.customer_name, c.customer_email, c.customer_phone].filter(Boolean).join(" · ") || "unknown"}`,
    c.summary ? `Summary: ${c.summary}` : null,
    c.symptoms ? `Symptoms: ${c.symptoms}` : null,
    c.error_codes?.length ? `Error codes: ${c.error_codes.join(", ")}` : null,
    c.steps_tried?.length ? `Already tried:\n${c.steps_tried.map((s) => `  - ${s}`).join("\n")}` : null,
    c.likely_causes?.length ? `Likely causes (unconfirmed):\n${c.likely_causes.map((s) => `  - ${s}`).join("\n")}` : null,
  ].filter(Boolean).join("\n");
}

function exportCsv(rows: SupportCase[]) {
  const cols = ["id", "created_at", "appliance_name", "outcome", "category", "safety_flag", "completeness",
    "customer_name", "customer_email", "customer_phone", "symptoms", "error_codes", "steps_tried", "summary", "resolution_note"] as const;
  const esc = (v: unknown) => `"${(Array.isArray(v) ? v.join("; ") : String(v ?? "")).replace(/"/g, '""')}"`;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `scana-support-cases-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SupportCasesPage() {
  const { user } = useAuth();
  const businessId = user?.business_id;

  const [cases, setCases] = useState<SupportCase[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | Outcome>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SupportCase | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    setError(null);
    try {
      const [list, m] = await Promise.all([api.cases.list(businessId), api.cases.metrics(businessId, 30)]);
      const rows = unwrap<SupportCase[]>(list);
      setCases(Array.isArray(rows) ? rows : []);
      setMetrics(unwrap(m));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load support cases");
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: cases.length };
    for (const k of Object.keys(OUTCOME_META)) c[k] = cases.filter((x) => x.outcome === k).length;
    return c;
  }, [cases]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (filter !== "all" && c.outcome !== filter) return false;
      if (!q) return true;
      return [c.customer_name, c.customer_email, c.appliance_name, c.symptoms, c.summary, ...(c.error_codes ?? [])]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [cases, filter, search]);

  const open = (c: SupportCase) => { setSelected(c); setNote(c.resolution_note ?? ""); setCopied(false); };

  const update = async (patch: { outcome?: Outcome; resolution_note?: string }) => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = unwrap<SupportCase>(await api.cases.update(selected.id, patch));
      const merged = { ...selected, ...res, appliance_name: selected.appliance_name };
      setCases((prev) => prev.map((c) => (c.id === selected.id ? merged : c)));
      setSelected(merged);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const copyBrief = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(caseBrief(selected));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const rate = metrics?.verified_resolution_rate;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>
      <PageHeader
        icon={ClipboardCheck}
        title="Support Cases"
        subtitle="Every customer journey the AI handled — fixed in chat, or handed to your team with the full story."
        color="#7C3AED"
        actions={
          <>
            <button onClick={load} className={secondaryButton} style={secondaryButtonStyle}>
              <RefreshCw size={14} /> Refresh
            </button>
            <button onClick={() => exportCsv(visible)} disabled={!visible.length}
              className={`${primaryButton} disabled:opacity-50`} style={primaryButtonStyle}>
              <Download size={14} /> Export CSV
            </button>
          </>
        }
      />

      <StatGrid cols={4}>
        <StatTile icon={Sparkles} label="Fixed by AI" value={rate === null || rate === undefined ? "—" : `${rate}%`} color="#059669"
          hint={`${metrics?.resolved_by_ai ?? 0} confirmed by customers · 30 days`} delay={0.05} />
        <StatTile icon={Clock} label="Need a person" value={counts.open + counts.escalated} color="#D97706"
          hint={`${counts.escalated} escalated`} delay={0.1} />
        <StatTile icon={Gauge} label="Case completeness" value={metrics?.avg_case_completeness == null ? "—" : `${metrics.avg_case_completeness}%`} color="#7C3AED"
          hint="Info your team gets up front" delay={0.15} />
        <StatTile icon={AlertTriangle} label="Safety stops" value={metrics?.safety_stops ?? 0} color="#DC2626"
          hint="AI refused DIY and escalated" delay={0.2} />
      </StatGrid>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <SearchBox value={search} onChange={setSearch} placeholder="Search customer, product, symptom, error code…" className="lg:w-96" />
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: counts.all },
            ...(Object.keys(OUTCOME_META) as Outcome[]).map((k) => ({ value: k, label: OUTCOME_META[k].label, count: counts[k] })),
          ]}
        />
      </div>

      <Panel padded={false} className="overflow-hidden">
        {loading ? (
          <LoadingRows rows={5} />
        ) : error ? (
          <EmptyState icon={ClipboardCheck} title="Couldn't load support cases" body={error}
            action={<button onClick={load} className={secondaryButton} style={secondaryButtonStyle}><RefreshCw size={14} /> Try again</button>} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title={cases.length === 0 ? "No support journeys yet" : "Nothing matches"}
            body={cases.length === 0
              ? "When customers chat with a product's assistant, each journey lands here — confirmed fixes, and cases the AI prepared for your team."
              : "Try another filter or search term."}
            action={cases.length === 0
              ? <Link href="/dashboard/appliances" className={primaryButton} style={primaryButtonStyle}>Test a product&apos;s chatbot</Link>
              : undefined}
          />
        ) : (
          <ul>
            {visible.map((c) => {
              const meta = OUTCOME_META[c.outcome] ?? OUTCOME_META.open;
              return (
                <li key={c.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                  <button type="button" onClick={() => open(c)}
                    className="w-full text-left px-5 py-4 flex gap-4 items-start hover:bg-[var(--color-bg)] transition-colors cursor-pointer">
                    <Avatar name={c.customer_name || c.customer_email || "Customer"} size={40} />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-sm" style={{ color: "var(--color-text)" }}>
                          {c.customer_name || c.customer_email || "Anonymous customer"}
                        </p>
                        <span className="text-xs" style={{ color: "var(--color-muted)" }}>· {c.appliance_name ?? "Product"}</span>
                        {c.safety_flag && (
                          <StatusPill label={SAFETY_LABEL[c.safety_flag] ?? "Safety"} color="#B91C1C" bg="#FEE2E2" icon={AlertTriangle} />
                        )}
                      </div>
                      <p className="text-sm mt-1 line-clamp-2" style={{ color: "var(--color-sub)" }}>
                        {c.summary || c.symptoms || "No description yet"}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2">
                        {c.error_codes?.length ? (
                          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)" }}>
                            {c.error_codes.join(" · ")}
                          </span>
                        ) : null}
                        {c.outcome !== "resolved_by_ai" && (
                          <span className="flex items-center gap-2 text-[11px]" style={{ color: "var(--color-muted)" }}>
                            <span className="w-16 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-surface)" }}>
                              <span className="block h-full rounded-full" style={{ width: `${c.completeness}%`, backgroundColor: completenessColor(c.completeness) }} />
                            </span>
                            {c.completeness}% complete
                          </span>
                        )}
                        <span className="text-[11px]" style={{ color: "var(--color-muted)" }}>{timeAgo(c.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusPill label={meta.label} color={meta.color} bg={meta.bg} icon={meta.icon} />
                      <ChevronRight size={15} className="hidden sm:block" style={{ color: "var(--color-border-strong)" }} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <AnimatePresence>
        {selected && (
          <Drawer
            open
            onClose={() => setSelected(null)}
            icon={selected.safety_flag ? AlertTriangle : ClipboardCheck}
            color={selected.safety_flag ? "#DC2626" : "#7C3AED"}
            title={`Case ${selected.id.slice(0, 8).toUpperCase()}`}
            subtitle={`${selected.appliance_name ?? "Product"} · ${new Date(selected.created_at).toLocaleString()}`}
          >
            {selected.safety_flag && (
              <div className="rounded-2xl p-4 flex gap-3" style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA" }}>
                <AlertTriangle size={18} color="#DC2626" className="shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold" style={{ color: "#B91C1C" }}>{SAFETY_LABEL[selected.safety_flag] ?? "Safety concern"}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#991B1B" }}>
                    The AI told the customer to stop using the appliance and gave no DIY steps. Send a qualified technician.
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <div className="flex items-center justify-between mb-2">
                <FieldLabel>Brief for your team</FieldLabel>
                <button onClick={copyBrief} className="flex items-center gap-1 text-xs font-semibold cursor-pointer" style={{ color: "var(--color-primary)" }}>
                  {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Copied" : "Copy brief"}
                </button>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-text)" }}>
                {selected.summary || selected.symptoms || "No summary yet."}
              </p>
              {selected.outcome !== "resolved_by_ai" && (
                <div className="mt-3 flex items-center gap-2 text-xs" style={{ color: "var(--color-muted)" }}>
                  <span className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-surface)" }}>
                    <span className="block h-full rounded-full" style={{ width: `${selected.completeness}%`, backgroundColor: completenessColor(selected.completeness) }} />
                  </span>
                  {selected.completeness}% of what an agent needs
                </div>
              )}
            </div>

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Customer</FieldLabel>
              <div className="flex items-center gap-3">
                <Avatar name={selected.customer_name || selected.customer_email || "Customer"} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm" style={{ color: "var(--color-text)" }}>{selected.customer_name || "Name not given"}</p>
                  <div className="flex flex-wrap gap-x-3 text-xs">
                    {selected.customer_email && (
                      <a href={`mailto:${selected.customer_email}?subject=${encodeURIComponent(`Your support case ${selected.id.slice(0, 8).toUpperCase()}`)}`}
                        className="flex items-center gap-1" style={{ color: "var(--color-primary)" }}>
                        <Mail size={11} /> {selected.customer_email}
                      </a>
                    )}
                    {selected.customer_phone && (
                      <a href={`tel:${selected.customer_phone}`} className="flex items-center gap-1" style={{ color: "var(--color-primary)" }}>
                        <Phone size={11} /> {selected.customer_phone}
                      </a>
                    )}
                    {!selected.customer_email && !selected.customer_phone && (
                      <span style={{ color: "var(--color-muted)" }}>No contact details captured</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-4 space-y-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <div>
                <FieldLabel>What the customer reported</FieldLabel>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>{selected.symptoms || "—"}</p>
              </div>
              <div>
                <FieldLabel>Error codes</FieldLabel>
                {selected.error_codes?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selected.error_codes.map((e) => (
                      <span key={e} className="text-xs font-mono font-semibold px-2 py-1 rounded-lg" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)" }}>{e}</span>
                    ))}
                  </div>
                ) : <p className="text-sm" style={{ color: "var(--color-muted)" }}>None reported</p>}
              </div>
              <div>
                <FieldLabel>Already tried</FieldLabel>
                {selected.steps_tried?.length ? (
                  <ul className="space-y-1.5">
                    {selected.steps_tried.map((s) => (
                      <li key={s} className="flex gap-2 text-sm" style={{ color: "var(--color-text)" }}>
                        <CheckCircle2 size={14} className="shrink-0 mt-0.5" style={{ color: "var(--color-muted)" }} /> {s}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm" style={{ color: "var(--color-muted)" }}>Nothing recorded</p>}
              </div>
              {selected.likely_causes?.length ? (
                <div>
                  <FieldLabel>AI&apos;s likely causes — not confirmed</FieldLabel>
                  <ul className="space-y-1">
                    {selected.likely_causes.map((s) => (
                      <li key={s} className="text-sm" style={{ color: "var(--color-sub)" }}>• {s}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {selected.outcome !== "resolved_by_ai" && <TeamCaseJourney caseId={selected.id} />}

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Status</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(OUTCOME_META) as Outcome[]).map((k) => {
                  const m = OUTCOME_META[k];
                  const active = selected.outcome === k;
                  return (
                    <button key={k} onClick={() => update({ outcome: k })} disabled={saving || active}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:cursor-default transition-opacity"
                      style={{
                        backgroundColor: active ? m.bg : "var(--color-bg)",
                        color: active ? m.color : "var(--color-sub)",
                        border: `1px solid ${active ? m.color + "40" : "var(--color-border)"}`,
                        opacity: saving && !active ? 0.6 : 1,
                      }}>
                      <m.icon size={14} /> {m.label}
                    </button>
                  );
                })}
              </div>
              <label className="block text-xs font-semibold mt-4 mb-1" style={{ color: "var(--color-sub)" }}>Resolution note</label>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3}
                placeholder="What fixed it? Shared with your team only."
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none resize-none focus:ring-2 focus:ring-indigo-200"
                style={{ backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" }} />
              <button onClick={() => update({ resolution_note: note })} disabled={saving || note === (selected.resolution_note ?? "")}
                className={`${primaryButton} mt-2 disabled:opacity-50`} style={primaryButtonStyle}>
                {saving ? "Saving…" : "Save note"}
              </button>
            </div>
          </Drawer>
        )}
      </AnimatePresence>
    </div>
  );
}
