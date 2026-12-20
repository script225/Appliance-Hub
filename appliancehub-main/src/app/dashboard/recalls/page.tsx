"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ShieldAlert, Plus, ExternalLink, Edit3, Trash2, AlertTriangle, Info, Power } from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";
import { Panel, StatTile, StatGrid, StatusPill, EmptyState, LoadingRows, Drawer, FieldLabel } from "@/components/dashboard/ui";
import { ApplianceImage } from "@/components/dashboard/appliance-image";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/hooks";

interface Recall {
  id: string;
  appliance_id: string | null;
  title: string;
  description: string;
  remedy: string;
  affected_models: string[] | null;
  serial_from: string | null;
  serial_to: string | null;
  severity: "safety" | "quality";
  official_url: string | null;
  is_active: boolean;
  created_at: string;
}

const BLANK = {
  appliance_id: "", title: "", description: "", remedy: "", models: "",
  serial_from: "", serial_to: "", severity: "safety", official_url: "", is_active: true,
};

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
const inputStyle = { backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" } as const;

export default function RecallsPage() {
  const { user } = useAuth();
  const businessId = user?.business_id;

  const [recalls, setRecalls] = useState<Recall[]>([]);
  const [appliances, setAppliances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const [r, a] = await Promise.all([api.insights.recalls(businessId), api.dashboard.getAppliances(businessId, 200)]);
      const rows = unwrap<Recall[]>(r);
      const list = unwrap<any[]>(a);
      setRecalls(Array.isArray(rows) ? rows : []);
      setAppliances(Array.isArray(list) ? list : []);
    } catch {
      setRecalls([]);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => { load(); }, [load]);

  const byId = new Map(appliances.map((a) => [a.id, a]));
  const active = recalls.filter((r) => r.is_active);

  const openNew = () => { setForm({ ...BLANK }); setEditingId(null); setError(null); };
  const openEdit = (r: Recall) => {
    setForm({
      appliance_id: r.appliance_id ?? "", title: r.title, description: r.description, remedy: r.remedy,
      models: (r.affected_models ?? []).join(", "), serial_from: r.serial_from ?? "", serial_to: r.serial_to ?? "",
      severity: r.severity, official_url: r.official_url ?? "", is_active: r.is_active,
    });
    setEditingId(r.id);
    setError(null);
  };

  const save = async () => {
    if (!form || !businessId) return;
    setSaving(true);
    setError(null);
    const payload = {
      business_id: businessId,
      appliance_id: form.appliance_id || null,
      title: form.title,
      description: form.description,
      remedy: form.remedy,
      affected_models: form.models.split(",").map((m) => m.trim()).filter(Boolean),
      serial_from: form.serial_from || null,
      serial_to: form.serial_to || null,
      severity: form.severity,
      official_url: form.official_url || null,
      is_active: form.is_active,
    };
    try {
      if (editingId) await api.insights.updateRecall(editingId, payload);
      else await api.insights.createRecall(payload);
      setForm(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the notice");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (r: Recall) => {
    setRecalls((prev) => prev.map((x) => (x.id === r.id ? { ...x, is_active: !x.is_active } : x)));
    try { await api.insights.updateRecall(r.id, { is_active: !r.is_active }); } catch { load(); }
  };

  const remove = async (r: Recall) => {
    if (!confirm(`Delete "${r.title}"? Customers will stop seeing it.`)) return;
    setRecalls((prev) => prev.filter((x) => x.id !== r.id));
    try { await api.insights.deleteRecall(r.id); } catch { load(); }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>
      <PageHeader
        icon={ShieldAlert}
        title="Recalls & Safety"
        subtitle="Publish recall and safety notices. Customers see them when they scan the product, and the AI won't give repair steps that ignore them."
        color="#DC2626"
        actions={<button onClick={openNew} className={primaryButton} style={primaryButtonStyle}><Plus size={15} /> New notice</button>}
      />

      <StatGrid cols={3}>
        <StatTile icon={ShieldAlert} label="Active notices" value={active.length} color="#DC2626" delay={0.05} />
        <StatTile icon={AlertTriangle} label="Safety recalls" value={active.filter((r) => r.severity === "safety").length} color="#D97706" delay={0.1} />
        <StatTile icon={Info} label="Quality notices" value={active.filter((r) => r.severity === "quality").length} color="#0891B2" delay={0.15} />
      </StatGrid>

      <div className="rounded-2xl p-4 mb-5 flex gap-3 text-sm" style={{ backgroundColor: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E" }}>
        <Info size={16} className="shrink-0 mt-0.5" />
        <p>
          Scana doesn&apos;t pull from government recall databases. Publish notices here from your official recall and link the
          official page. Matching is strict: the chosen product, or exact model numbers, optionally limited to a serial range.
        </p>
      </div>

      {loading ? (
        <Panel padded={false}><LoadingRows /></Panel>
      ) : recalls.length === 0 ? (
        <Panel>
          <EmptyState icon={ShieldAlert} title="No notices published"
            body="If a product has a recall or a known safety issue, publish it here so every customer who scans the product is told."
            action={<button onClick={openNew} className={primaryButton} style={primaryButtonStyle}><Plus size={15} /> New notice</button>} />
        </Panel>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {recalls.map((r) => {
            const a = r.appliance_id ? byId.get(r.appliance_id) : null;
            return (
              <Panel key={r.id} className={r.is_active ? "" : "opacity-60"}>
                <div className="flex gap-4">
                  {a ? (
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0"><ApplianceImage appliance={a} className="w-full h-full" iconSize={24} /></div>
                  ) : (
                    <span className="w-16 h-16 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "#FEE2E2" }}>
                      <ShieldAlert size={24} color="#DC2626" />
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill label={r.severity === "safety" ? "Safety recall" : "Quality notice"}
                        color={r.severity === "safety" ? "#B91C1C" : "#0E7490"} bg={r.severity === "safety" ? "#FEE2E2" : "#CFFAFE"} />
                      {!r.is_active && <StatusPill label="Paused" color="#475569" bg="#F1F5F9" />}
                    </div>
                    <p className="font-bold mt-1.5" style={{ color: "var(--color-text)" }}>{r.title}</p>
                    <p className="text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>
                      {[a?.name, ...(r.affected_models ?? [])].filter(Boolean).join(" · ")}
                      {r.serial_from || r.serial_to ? ` · serials ${r.serial_from ?? "…"}–${r.serial_to ?? "…"}` : ""}
                    </p>
                  </div>
                </div>
                <p className="text-sm mt-3" style={{ color: "var(--color-sub)" }}>{r.description}</p>
                <div className="rounded-xl p-3 mt-3 text-sm" style={{ backgroundColor: "var(--color-bg)" }}>
                  <span className="font-semibold" style={{ color: "var(--color-text)" }}>What customers should do: </span>
                  <span style={{ color: "var(--color-sub)" }}>{r.remedy}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  {r.official_url && (
                    <a href={r.official_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs font-semibold mr-auto" style={{ color: "var(--color-primary)" }}>
                      Official notice <ExternalLink size={11} />
                    </a>
                  )}
                  <button onClick={() => toggle(r)} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style={{ border: "1px solid var(--color-border)", color: "var(--color-sub)" }}>
                    <Power size={12} /> {r.is_active ? "Pause" : "Activate"}
                  </button>
                  <button onClick={() => openEdit(r)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style={{ border: "1px solid var(--color-border)", color: "var(--color-sub)" }}>
                    <Edit3 size={12} /> Edit
                  </button>
                  <button onClick={() => remove(r)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer" style={{ backgroundColor: "#FEF2F2", color: "#DC2626" }}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {form && (
          <Drawer open onClose={() => setForm(null)} icon={ShieldAlert} color="#DC2626"
            title={editingId ? "Edit notice" : "Publish a notice"} subtitle="Shown to customers who scan an affected product">
            <div className="rounded-2xl p-4 space-y-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Which products</FieldLabel>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Product</label>
                <select value={form.appliance_id} onChange={(e) => setForm({ ...form, appliance_id: e.target.value })} className={inputClass} style={inputStyle}>
                  <option value="">Match by model numbers instead</option>
                  {appliances.map((a) => <option key={a.id} value={a.id}>{a.name}{a.model ? ` (${a.model})` : ""}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Affected model numbers</label>
                <input value={form.models} onChange={(e) => setForm({ ...form, models: e.target.value })} placeholder="WF45T6000AW, WF45T6100AW" className={inputClass} style={inputStyle} />
                <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>Exact model numbers, separated by commas</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Serial from</label>
                  <input value={form.serial_from} onChange={(e) => setForm({ ...form, serial_from: e.target.value })} placeholder="Optional" className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Serial to</label>
                  <input value={form.serial_to} onChange={(e) => setForm({ ...form, serial_to: e.target.value })} placeholder="Optional" className={inputClass} style={inputStyle} />
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-4 space-y-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>The notice</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                {(["safety", "quality"] as const).map((sev) => (
                  <button key={sev} type="button" onClick={() => setForm({ ...form, severity: sev })}
                    className="px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                    style={{
                      backgroundColor: form.severity === sev ? (sev === "safety" ? "#FEE2E2" : "#CFFAFE") : "var(--color-bg)",
                      color: form.severity === sev ? (sev === "safety" ? "#B91C1C" : "#0E7490") : "var(--color-sub)",
                      border: "1px solid var(--color-border)",
                    }}>
                    {sev === "safety" ? "Safety recall" : "Quality notice"}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Power cord may overheat" className={inputClass} style={inputStyle} />
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>What is wrong and the risk *</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className={`${inputClass} resize-none`} style={inputStyle} />
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>What customers should do *</label>
                <textarea value={form.remedy} onChange={(e) => setForm({ ...form, remedy: e.target.value })} rows={3} className={`${inputClass} resize-none`} style={inputStyle}
                  placeholder="Stop using the appliance and book a free replacement of the power cord." />
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Official notice link</label>
                <input value={form.official_url} onChange={(e) => setForm({ ...form, official_url: e.target.value })} placeholder="https://…" className={inputClass} style={inputStyle} />
              </div>
            </div>

            {error && <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>}
            <button onClick={save}
              disabled={saving || !form.title.trim() || !form.description.trim() || !form.remedy.trim() || (!form.appliance_id && !form.models.trim())}
              className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-50" style={{ background: "linear-gradient(135deg,#DC2626,#F97316)" }}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Publish notice"}
            </button>
          </Drawer>
        )}
      </AnimatePresence>
    </div>
  );
}
