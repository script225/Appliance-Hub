"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, BookOpen, Plus, Trash2, Loader2, Wrench, HelpCircle, X } from "lucide-react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/hooks";
import { Panel, EmptyState, StatusPill } from "@/components/dashboard/ui";
import { primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";

interface MaintenanceItem {
  id: string;
  title: string;
  frequency: string;
  interval_days: number | null;
  details: string | null;
  source: "manual" | "custom";
  pages?: number[];
}

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
const inputStyle = { backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" } as const;

/**
 * Maintenance schedule for one appliance: tasks verified from the uploaded
 * manual (read-only, with page numbers) plus tasks the brand adds itself.
 * The customer chatbot answers "how often should I…" from the same list.
 */
export function MaintenancePanel({ applianceId, color = "#6366F1" }: { applianceId: string; color?: string }) {
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [frequency, setFrequency] = useState("");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = unwrap<MaintenanceItem[]>(await api.cases.maintenance(applianceId));
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [applianceId]);

  useEffect(() => { load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !frequency.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.cases.addMaintenance(applianceId, { title, frequency, details: details || undefined });
      setTitle(""); setFrequency(""); setDetails("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the task");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    try { await api.cases.deleteMaintenance(id); } catch { load(); }
  };

  const fromManual = items.filter((i) => i.source === "manual").length;

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-6">
      <Panel padded={false} title="Maintenance schedule"
        subtitle={loading ? "Loading…" : `${items.length} task${items.length === 1 ? "" : "s"} · ${fromManual} from the manual`}>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin" size={20} style={{ color: "var(--color-muted)" }} /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={CalendarClock} title="No maintenance tasks yet"
            body="Tasks are pulled automatically from the maintenance section of an uploaded manual once the AI has verified it. You can also add your own." />
        ) : (
          <ul>
            {items.map((t) => (
              <li key={t.id} className="group flex items-start gap-3 px-5 py-4" style={{ borderTop: "1px solid var(--color-border)" }}>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: color + "18" }}>
                  {t.source === "manual" ? <BookOpen size={16} style={{ color }} /> : <Wrench size={16} style={{ color }} />}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{t.title}</p>
                  {t.details && <p className="text-xs mt-0.5" style={{ color: "var(--color-sub)" }}>{t.details}</p>}
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <StatusPill label={t.frequency} color="#4338CA" bg="#EEF2FF" icon={CalendarClock} />
                    {t.source === "manual"
                      ? <span className="text-[11px]" style={{ color: "var(--color-muted)" }}>Verified from manual{t.pages?.length ? ` · p.${t.pages.join(", ")}` : ""}</span>
                      : <span className="text-[11px]" style={{ color: "var(--color-muted)" }}>Added by your team</span>}
                  </div>
                </div>
                {t.source === "custom" && (
                  <button type="button" onClick={() => remove(t.id)} title="Remove"
                    className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ color: "#DC2626", backgroundColor: "#FEF2F2" }}>
                    <Trash2 size={13} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Add a task" subtitle="Shown to customers who ask the chatbot how to look after this product">
        <form onSubmit={add} className="space-y-3">
          <div>
            <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Task *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Clean the drain pump filter" className={inputClass} style={inputStyle} />
          </div>
          <div>
            <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>How often *</label>
            <input value={frequency} onChange={(e) => setFrequency(e.target.value)} placeholder="Every 3 months" className={inputClass} style={inputStyle} />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {["Weekly", "Monthly", "Every 3 months", "Every 6 months", "Yearly"].map((f) => (
                <button key={f} type="button" onClick={() => setFrequency(f)}
                  className="text-[11px] px-2.5 py-1 rounded-full cursor-pointer"
                  style={{ backgroundColor: frequency === f ? "var(--color-primary-light)" : "var(--color-bg)", color: frequency === f ? "var(--color-primary-dark)" : "var(--color-muted)", border: "1px solid var(--color-border)" }}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Details</label>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={2} className={`${inputClass} resize-none`} style={inputStyle}
              placeholder="Unplug first. Keep a towel ready for residual water." />
          </div>
          {error && <p className="text-xs" style={{ color: "#DC2626" }}>{error}</p>}
          <button type="submit" disabled={saving || !title.trim() || !frequency.trim()}
            className={`${primaryButton} w-full justify-center disabled:opacity-50`} style={primaryButtonStyle}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add task
          </button>
        </form>
      </Panel>
    </div>
  );
}

/** Questions customers asked about this product that its manuals couldn't answer. */
export function ApplianceGaps({ applianceId }: { applianceId: string }) {
  const { user } = useAuth();
  const businessId = user?.business_id;
  const [gaps, setGaps] = useState<Array<{ id: string; question: string; times_asked: number; updated_at: string }>>([]);

  useEffect(() => {
    if (!businessId) return;
    api.cases.gaps(businessId, applianceId)
      .then((res) => {
        const list = unwrap<unknown>(res);
        setGaps(Array.isArray(list) ? (list as typeof gaps) : []);
      })
      .catch(() => setGaps([]));
  }, [businessId, applianceId]);

  return (
    <Panel padded={false} className="mt-6" title="Questions your manuals couldn't answer"
      subtitle="Upload a document that covers these and the chatbot will answer them next time">
      {gaps.length === 0 ? (
        <p className="px-5 pb-5 text-sm" style={{ color: "var(--color-muted)" }}>
          None yet — every customer question so far matched this product&apos;s documents.
        </p>
      ) : (
        <ul>
          {gaps.map((g) => (
            <li key={g.id} className="group flex items-start gap-3 px-5 py-3" style={{ borderTop: "1px solid var(--color-border)" }}>
              <HelpCircle size={15} className="shrink-0 mt-0.5" style={{ color: "#D97706" }} />
              <p className="flex-1 text-sm" style={{ color: "var(--color-text)" }}>{g.question}</p>
              <span className="text-xs font-semibold shrink-0" style={{ color: "var(--color-muted)" }}>{g.times_asked}×</span>
              <button type="button" title="Dismiss"
                onClick={async () => {
                  setGaps((prev) => prev.filter((x) => x.id !== g.id));
                  try { await api.cases.dismissGap(g.id); } catch { /* hidden locally */ }
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 rounded-md flex items-center justify-center cursor-pointer"
                style={{ color: "var(--color-muted)" }}>
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
