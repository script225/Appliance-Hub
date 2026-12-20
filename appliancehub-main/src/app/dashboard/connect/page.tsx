"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Cable, LayoutDashboard, Database, Webhook, Send, History, Plus, Upload, CheckCircle2,
  AlertTriangle, CircleDashed, XCircle, Copy, Check, RefreshCw, KeyRound, Trash2, Pause,
  Play, FlaskConical, ExternalLink, ShieldCheck, Loader2, FileSpreadsheet, ArrowRight, Clock,
  type LucideIcon,
} from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle, secondaryButton, secondaryButtonStyle } from "@/components/dashboard/page-header";
import {
  Panel, StatTile, StatGrid, TabBar, FilterChips, StatusPill, EmptyState, LoadingRows, Drawer, FieldLabel,
} from "@/components/dashboard/ui";
import { api } from "@/lib/api-client";

type Tab = "overview" | "products" | "connections" | "deliveries" | "history";

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

function when(v?: string | null) {
  if (!v) return "—";
  return new Date(v).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
const inputStyle = { backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" } as const;
const box = { backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" } as const;

const CONN_STATUS: Record<string, { label: string; color: string; bg: string; icon: LucideIcon }> = {
  pending: { label: "Needs a test", color: "#B45309", bg: "#FEF3C7", icon: CircleDashed },
  paused:  { label: "Paused",       color: "#475569", bg: "#F1F5F9", icon: Pause },
  active:  { label: "Active",       color: "#047857", bg: "#D1FAE5", icon: CheckCircle2 },
  error:   { label: "Failing",      color: "#B91C1C", bg: "#FEE2E2", icon: AlertTriangle },
};

const DELIVERY_STATUS: Record<string, { label: string; color: string; bg: string; icon: LucideIcon }> = {
  pending_approval: { label: "Awaiting approval", color: "#B45309", bg: "#FEF3C7", icon: ShieldCheck },
  queued:           { label: "Queued",            color: "#4338CA", bg: "#EEF2FF", icon: Clock },
  delivering:       { label: "Sending",           color: "#4338CA", bg: "#EEF2FF", icon: Loader2 },
  delivered:        { label: "Delivered",         color: "#047857", bg: "#D1FAE5", icon: CheckCircle2 },
  failed:           { label: "Failed",            color: "#B91C1C", bg: "#FEE2E2", icon: XCircle },
  rejected:         { label: "Cancelled",         color: "#475569", bg: "#F1F5F9", icon: XCircle },
};

const ROW_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  new:       { label: "New",       color: "#047857", bg: "#D1FAE5" },
  update:    { label: "Update",    color: "#4338CA", bg: "#EEF2FF" },
  ambiguous: { label: "Ambiguous", color: "#B45309", bg: "#FEF3C7" },
  invalid:   { label: "Invalid",   color: "#B91C1C", bg: "#FEE2E2" },
};

export default function ScanaConnectPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<any>(null);

  const loadOverview = useCallback(() => {
    api.connect.overview().then((r) => setOverview(unwrap(r))).catch(() => setOverview(null));
  }, []);
  useEffect(() => { loadOverview(); }, [loadOverview, tab]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>
      <PageHeader
        icon={Cable}
        title="Scana Connect"
        subtitle="Bring in your product catalogue and send cases the AI couldn't solve straight into your own help desk — without replacing it."
        color="#0D9488"
      />

      <TabBar
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview", icon: LayoutDashboard },
          { value: "products", label: "Product data", icon: Database },
          { value: "connections", label: "Connections", icon: Webhook, count: overview?.connections?.total },
          { value: "deliveries", label: "Deliveries", icon: Send, count: overview?.deliveries?.pending_approval || undefined },
          { value: "history", label: "History & audit", icon: History },
        ]}
      />

      {tab === "overview" && <OverviewTab data={overview} go={setTab} />}
      {tab === "products" && <ProductsTab onImported={loadOverview} />}
      {tab === "connections" && <ConnectionsTab onChange={loadOverview} />}
      {tab === "deliveries" && <DeliveriesTab onChange={loadOverview} />}
      {tab === "history" && <HistoryTab />}
    </div>
  );
}

// ── Overview ────────────────────────────────────────────────────────────────

function OverviewTab({ data, go }: { data: any; go: (t: Tab) => void }) {
  if (!data) return <Panel padded={false}><LoadingRows rows={3} /></Panel>;
  const steps = [
    { done: data.products > 0, title: "Add product data", body: "Upload your catalogue CSV so every model is recognised.", tab: "products" as Tab },
    { done: data.connections.total > 0, title: "Connect your help desk", body: "Add a signed webhook — works with n8n, Zapier, Make or your own middleware.", tab: "connections" as Tab },
    { done: data.connections.active > 0, title: "Test, then activate", body: "Send a test event, keep approval on, and activate when tickets look right.", tab: "connections" as Tab },
    { done: data.deliveries.delivered_30d > 0, title: "First case delivered", body: "Cases the AI couldn't solve arrive in your queue with the full story.", tab: "deliveries" as Tab },
  ];
  return (
    <>
      <StatGrid cols={4}>
        <StatTile icon={Database} label="Products" value={data.products} color="#6366F1" hint={`${data.identifiers} extra identifiers`} />
        <StatTile icon={Webhook} label="Active connections" value={data.connections.active} color="#0D9488"
          hint={data.connections.error ? `${data.connections.error} failing` : `${data.connections.total} total`} />
        <StatTile icon={ShieldCheck} label="Awaiting approval" value={data.deliveries.pending_approval} color="#D97706" />
        <StatTile icon={Send} label="Delivered · 30 days" value={data.deliveries.delivered_30d} color="#059669"
          hint={[data.deliveries.failed ? `${data.deliveries.failed} failed` : "No failures", data.stale_cases ? `${data.stale_cases} stale` : null].filter(Boolean).join(" · ")} />
      </StatGrid>

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <Panel title="Set up in four steps" subtitle="Integrate — don't replace. Your help desk stays the system of record.">
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li key={s.title}>
                <button type="button" onClick={() => go(s.tab)}
                  className="w-full flex items-start gap-3 p-3 rounded-xl text-left hover:bg-[var(--color-bg)] cursor-pointer transition-colors">
                  <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                    style={{ background: s.done ? "#059669" : "var(--color-surface)", color: s.done ? "#FFFFFF" : "var(--color-muted)" }}>
                    {s.done ? <Check size={14} /> : i + 1}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold" style={{ color: "var(--color-text)" }}>{s.title}</span>
                    <span className="block text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>{s.body}</span>
                  </span>
                  <ArrowRight size={14} className="mt-2" style={{ color: "var(--color-border-strong)" }} />
                </button>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Last catalogue import">
          {data.last_import ? (
            <div className="space-y-2 text-sm">
              <p style={{ color: "var(--color-text)" }}><b>{data.last_import.source_name}</b></p>
              <p style={{ color: "var(--color-muted)" }}>{when(data.last_import.started_at)}</p>
              <RunCounts counts={data.last_import.counts} />
            </div>
          ) : (
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>No imports yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}

function RunCounts({ counts }: { counts?: Record<string, number> | null }) {
  if (!counts) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {Object.entries(counts).map(([k, v]) => (
        <span key={k} className="text-[11px] px-2 py-0.5 rounded-full capitalize" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-sub)" }}>
          {k.replace(/_/g, " ")} {v}
        </span>
      ))}
    </div>
  );
}

// ── Product data (file connector) ───────────────────────────────────────────

function ProductsTab({ onImported }: { onImported: () => void }) {
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<any>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [resolve, setResolve] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<string>("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const runPreview = async (text: string, map?: Record<string, string>) => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const p = unwrap<any>(await api.connect.previewImport(text, map));
      setPreview(p);
      setMapping(p.mapping ?? {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read the file");
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file: File) => {
    if (!/\.(csv|txt|tsv)$/i.test(file.name)) {
      setError("Upload a .csv file. In Excel or Google Sheets use File → Download/Save as → CSV.");
      return;
    }
    const text = await file.text();
    setCsv(text);
    setFileName(file.name);
    setResolve({});
    runPreview(text);
  };

  const doImport = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = unwrap<any>(await api.connect.runImport({ csv, mapping, file_name: fileName, resolve }));
      setResult(r);
      setPreview(null);
      onImported();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };

  const rows = useMemo(() => (preview?.rows ?? []).filter((r: any) => filter === "all" || r.status === filter), [preview, filter]);
  const importable = preview ? preview.summary.new + preview.summary.update + Object.keys(resolve).length : 0;
  const requiredMissing = preview?.fields?.filter((f: any) => f.required && !mapping[f.key]) ?? [];

  return (
    <div className="space-y-4">
      {result && (
        <div className="rounded-2xl p-4 flex gap-3" style={{ backgroundColor: result.status === "failed" ? "#FEF2F2" : "#ECFDF5", border: `1px solid ${result.status === "failed" ? "#FECACA" : "#A7F3D0"}` }}>
          {result.status === "failed" ? <XCircle size={18} color="#DC2626" /> : <CheckCircle2 size={18} color="#059669" />}
          <div className="text-sm">
            <p className="font-semibold" style={{ color: "var(--color-text)" }}>
              Import {result.status === "succeeded" ? "complete" : result.status}: {result.counts.created} created, {result.counts.updated} updated, {result.counts.skipped} skipped{result.counts.failed ? `, ${result.counts.failed} failed` : ""}
            </p>
            {result.errors?.slice(0, 5).map((e: string) => <p key={e} className="text-xs mt-0.5" style={{ color: "var(--color-sub)" }}>{e}</p>)}
            <p className="text-xs mt-1" style={{ color: "var(--color-muted)" }}>New products start as drafts — upload their manuals, then publish them.</p>
          </div>
        </div>
      )}

      <Panel title="Import a product catalogue" subtitle="CSV with one product per row. Nothing is saved until you confirm the preview.">
        <label
          className="flex flex-col items-center justify-center gap-2 p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-colors hover:bg-[var(--color-bg)]"
          style={{ borderColor: "var(--color-border-strong)" }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) onFile(f); }}
        >
          <FileSpreadsheet size={28} style={{ color: "var(--color-primary)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{fileName || "Drop a CSV here or click to choose"}</span>
          <span className="text-xs" style={{ color: "var(--color-muted)" }}>Columns like Model, Product name, Category, EAN, Image URL — names are matched automatically</span>
          <input type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
        </label>
        {error && <p className="text-sm mt-3" style={{ color: "#DC2626" }}>{error}</p>}
        {busy && !preview && <p className="text-sm mt-3 flex items-center gap-2" style={{ color: "var(--color-muted)" }}><Loader2 size={14} className="animate-spin" /> Reading file…</p>}
      </Panel>

      {preview && (
        <>
          <Panel title="Map your columns" subtitle="Required fields are marked *. Change a mapping to re-check the preview.">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {preview.fields.map((f: any) => (
                <div key={f.key}>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>{f.label}{f.required ? " *" : ""}</label>
                  <select
                    value={mapping[f.key] ?? ""}
                    onChange={(e) => {
                      const next: Record<string, string> = { ...mapping, [f.key]: e.target.value };
                      if (!e.target.value) delete next[f.key];
                      setMapping(next);
                      runPreview(csv, next);
                    }}
                    className={inputClass}
                    style={{ ...inputStyle, borderColor: f.required && !mapping[f.key] ? "#FCA5A5" : "var(--color-border)" }}
                  >
                    <option value="">— Not in file —</option>
                    {preview.headers.map((h: string) => <option key={h} value={h}>{h}</option>)}
                  </select>
                  {f.hint && <p className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>{f.hint}</p>}
                </div>
              ))}
            </div>
          </Panel>

          <Panel padded={false} title={`Preview · ${preview.summary.total} rows`}
            subtitle="Ambiguous rows are never merged automatically — pick the product they belong to, or leave them skipped."
            actions={
              <button onClick={doImport} disabled={busy || importable === 0 || requiredMissing.length > 0}
                className={`${primaryButton} disabled:opacity-50`} style={primaryButtonStyle}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Import {importable} product{importable === 1 ? "" : "s"}
              </button>
            }>
            <div className="px-5 pb-3">
              <FilterChips value={filter} onChange={setFilter} options={[
                { value: "all", label: "All", count: preview.summary.total },
                { value: "new", label: "New", count: preview.summary.new },
                { value: "update", label: "Update", count: preview.summary.update },
                { value: "ambiguous", label: "Ambiguous", count: preview.summary.ambiguous },
                { value: "invalid", label: "Invalid", count: preview.summary.invalid },
              ]} />
            </div>
            <div className="overflow-x-auto max-h-[480px]">
              <table className="w-full text-sm">
                <thead className="sticky top-0" style={{ backgroundColor: "var(--color-bg)" }}>
                  <tr style={{ borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }}>
                    {["Line", "Status", "Model", "Name", "Category", "What happens"].map((h) => (
                      <th key={h} className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 300).map((r: any) => {
                    const st = ROW_STATUS[r.status];
                    return (
                      <tr key={r.line} style={{ borderBottom: "1px solid var(--color-border)" }}>
                        <td className="px-4 py-2.5 text-xs" style={{ color: "var(--color-muted)" }}>{r.line}</td>
                        <td className="px-4 py-2.5"><StatusPill label={st.label} color={st.color} bg={st.bg} /></td>
                        <td className="px-4 py-2.5 font-mono text-xs" style={{ color: "var(--color-text)" }}>{r.record.model || "—"}</td>
                        <td className="px-4 py-2.5" style={{ color: "var(--color-text)" }}>{r.record.name || "—"}</td>
                        <td className="px-4 py-2.5 text-xs" style={{ color: "var(--color-sub)" }}>{r.record.category || "—"}</td>
                        <td className="px-4 py-2.5 text-xs" style={{ color: "var(--color-sub)" }}>
                          {r.status === "ambiguous" && r.match_ids.length > 0 ? (
                            <select value={resolve[String(r.line)] ?? ""} onChange={(e) => {
                              const next = { ...resolve };
                              if (e.target.value) next[String(r.line)] = e.target.value; else delete next[String(r.line)];
                              setResolve(next);
                            }} className="px-2 py-1.5 rounded-lg text-xs" style={inputStyle}>
                              <option value="">Skip ({r.reason})</option>
                              {r.match_ids.map((id: string, i: number) => <option key={id} value={id}>Update “{r.match_names[i]}”</option>)}
                            </select>
                          ) : r.reason}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {rows.length > 300 && <p className="px-4 py-3 text-xs" style={{ color: "var(--color-muted)" }}>Showing the first 300 rows. All rows are imported.</p>}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

// ── Connections ─────────────────────────────────────────────────────────────

function ConnectionsTab({ onChange }: { onChange: () => void }) {
  const [list, setList] = useState<any[] | null>(null);
  const [form, setForm] = useState<{ name: string; url: string; require_approval: boolean } | null>(null);
  const [secret, setSecret] = useState<{ value: string; name: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [testResult, setTestResult] = useState<Record<string, { ok: boolean; status: number; error?: string | null }>>({});
  const [showGuide, setShowGuide] = useState(false);

  const load = useCallback(() => {
    api.connect.connections().then((r) => setList(unwrap<any[]>(r) ?? [])).catch(() => setList([]));
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id);
    setError(null);
    try { await fn(); load(); onChange(); } catch (e) { setError(e instanceof Error ? e.message : "Action failed"); } finally { setBusy(null); }
  };

  const create = async () => {
    if (!form) return;
    setBusy("new");
    setError(null);
    try {
      const r = unwrap<any>(await api.connect.createConnection({ name: form.name, url: form.url, mode: "test", require_approval: form.require_approval }));
      setSecret({ value: r.secret, name: r.connection.name });
      setForm(null);
      load();
      onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the connection");
    } finally {
      setBusy(null);
    }
  };

  const test = (id: string) => act(id, async () => {
    const r = unwrap<any>(await api.connect.testConnection(id));
    setTestResult((t) => ({ ...t, [id]: { ok: r.ok, status: r.status, error: r.error } }));
  });

  const rotate = (c: any) => {
    if (!confirm(`Rotate the signing secret for "${c.name}"? Your receiver must be updated with the new secret.`)) return;
    act(c.id, async () => {
      const r = unwrap<any>(await api.connect.rotateSecret(c.id));
      setSecret({ value: r.secret, name: c.name });
    });
  };

  const remove = (c: any) => {
    if (!confirm(`Remove "${c.name}"? Pending deliveries are cancelled. This can't be undone.`)) return;
    act(c.id, () => api.connect.deleteConnection(c.id));
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" style={{ color: "var(--color-sub)" }}>
          Signed webhooks deliver cases to any help desk through n8n, Zapier, Make or your own endpoint.
        </p>
        <div className="flex gap-2">
          <button onClick={() => setShowGuide(true)} className={secondaryButton} style={secondaryButtonStyle}>Receiver guide</button>
          <button onClick={() => { setForm({ name: "Support webhook", url: "", require_approval: true }); setError(null); }} className={primaryButton} style={primaryButtonStyle}>
            <Plus size={15} /> New connection
          </button>
        </div>
      </div>

      {error && <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>}

      {list === null ? (
        <Panel padded={false}><LoadingRows rows={2} /></Panel>
      ) : list.length === 0 ? (
        <Panel>
          <EmptyState icon={Webhook} title="No connections yet"
            body="Add a webhook URL from your help desk's automation tool. Scana starts in test mode with human approval, so nothing reaches customers' tickets until you're ready." />
        </Panel>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {list.map((c) => {
            const st = CONN_STATUS[c.status] ?? CONN_STATUS.pending;
            const t = testResult[c.id];
            const live = c.config?.mode === "live";
            return (
              <Panel key={c.id}>
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "#CCFBF1" }}>
                    <Webhook size={18} color="#0D9488" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold" style={{ color: "var(--color-text)" }}>{c.name}</p>
                      <StatusPill label={st.label} color={st.color} bg={st.bg} icon={st.icon} />
                      <StatusPill label={live ? "Live" : "Test mode"} color={live ? "#B91C1C" : "#4338CA"} bg={live ? "#FEE2E2" : "#EEF2FF"} />
                    </div>
                    <p className="text-xs font-mono truncate mt-1" style={{ color: "var(--color-muted)" }}>{c.config?.url}</p>
                    <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>
                      Secret ••••{c.secret_hint} · tested {when(c.last_tested_at)} · last delivery {when(c.last_delivery_at)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {Object.entries(c.deliveries ?? {}).map(([k, v]) => (
                    <span key={k} className="text-[11px] px-2 py-0.5 rounded-full" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-sub)" }}>
                      {(DELIVERY_STATUS[k]?.label ?? k)} {String(v)}
                    </span>
                  ))}
                </div>

                {(t || c.last_error) && (
                  <p className="text-xs mt-3 rounded-lg px-3 py-2" style={{
                    backgroundColor: t?.ok ? "#ECFDF5" : "#FEF2F2", color: t?.ok ? "#047857" : "#B91C1C",
                  }}>
                    {t ? (t.ok ? `Test delivered — receiver answered HTTP ${t.status}.` : `Test failed: ${t.error}`) : c.last_error}
                  </p>
                )}

                <div className="mt-4 space-y-2 rounded-xl p-3" style={{ backgroundColor: "var(--color-bg)" }}>
                  <ToggleRow label="Require approval" hint="A person approves every case before it is sent"
                    on={c.config?.require_approval !== false} disabled={busy === c.id}
                    onToggle={() => act(c.id, () => api.connect.updateConnection(c.id, { require_approval: !(c.config?.require_approval !== false) }))} />
                  <ToggleRow label="Live mode" hint="Off = payloads are marked as test (X-Scana-Mode: test)"
                    on={live} disabled={busy === c.id}
                    onToggle={() => {
                      if (!live && !confirm("Switch to live? Your receiver will treat deliveries as real tickets.")) return;
                      act(c.id, () => api.connect.updateConnection(c.id, { mode: live ? "test" : "live" }));
                    }} />
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  <button onClick={() => test(c.id)} disabled={busy === c.id} className={secondaryButton} style={secondaryButtonStyle}>
                    {busy === c.id ? <Loader2 size={14} className="animate-spin" /> : <FlaskConical size={14} />} Send test
                  </button>
                  {c.status === "active" ? (
                    <button onClick={() => act(c.id, () => api.connect.updateConnection(c.id, { status: "paused" }))} disabled={busy === c.id} className={secondaryButton} style={secondaryButtonStyle}>
                      <Pause size={14} /> Pause
                    </button>
                  ) : (
                    <button onClick={() => act(c.id, () => api.connect.updateConnection(c.id, { status: "active" }))}
                      disabled={busy === c.id || !c.last_test_ok}
                      title={c.last_test_ok ? "Start sending cases" : "Send a successful test first"}
                      className={`${primaryButton} disabled:opacity-50`} style={primaryButtonStyle}>
                      <Play size={14} /> Activate
                    </button>
                  )}
                  <button onClick={() => rotate(c)} disabled={busy === c.id} className={secondaryButton} style={secondaryButtonStyle}>
                    <KeyRound size={14} /> Rotate secret
                  </button>
                  <button onClick={() => remove(c)} disabled={busy === c.id}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium ml-auto cursor-pointer" style={{ color: "#DC2626", backgroundColor: "#FEF2F2" }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {form && (
          <Drawer open onClose={() => setForm(null)} icon={Webhook} color="#0D9488" title="New webhook connection" subtitle="Starts in test mode — nothing is sent until you test and activate it">
            <div className="rounded-2xl p-4 space-y-4" style={box}>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} style={inputStyle} />
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Webhook URL *</label>
                <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://hooks.zapier.com/hooks/catch/…" className={inputClass} style={inputStyle} />
                <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>From n8n (Webhook node), Zapier (Catch Hook), Make (Custom webhook) or your own HTTPS endpoint.</p>
              </div>
              <ToggleRow label="Require approval" hint="Recommended for pilots: a person approves each case before sending"
                on={form.require_approval} onToggle={() => setForm({ ...form, require_approval: !form.require_approval })} />
            </div>
            {error && <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>}
            <button onClick={create} disabled={busy === "new" || !form.url.trim()} className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-50" style={{ background: "var(--scana-gradient)" }}>
              {busy === "new" ? "Creating…" : "Create connection"}
            </button>
          </Drawer>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {secret && (
          <Drawer open onClose={() => setSecret(null)} icon={KeyRound} color="#D97706" title="Copy your signing secret" subtitle={secret.name}>
            <div className="rounded-2xl p-4" style={{ backgroundColor: "#FFFBEB", border: "1px solid #FDE68A" }}>
              <p className="text-sm font-semibold" style={{ color: "#92400E" }}>This is the only time the secret is shown.</p>
              <p className="text-xs mt-1" style={{ color: "#92400E" }}>Store it in your receiver to verify the X-Scana-Signature header. If you lose it, rotate the secret.</p>
            </div>
            <div className="rounded-2xl p-4" style={box}>
              <FieldLabel>Signing secret</FieldLabel>
              <div className="flex gap-2">
                <code className="flex-1 text-xs break-all px-3 py-2.5 rounded-xl" style={{ backgroundColor: "var(--color-bg)", color: "var(--color-text)" }}>{secret.value}</code>
                <button onClick={() => copy(secret.value)} className={secondaryButton} style={secondaryButtonStyle}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <button onClick={() => setSecret(null)} className="w-full py-3 rounded-xl text-sm font-bold text-white" style={{ background: "var(--scana-gradient)" }}>
              I&apos;ve saved it
            </button>
          </Drawer>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGuide && <ReceiverGuide onClose={() => setShowGuide(false)} />}
      </AnimatePresence>
    </div>
  );
}

function ToggleRow({ label, hint, on, onToggle, disabled }: { label: string; hint: string; on: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onToggle} disabled={disabled} className="w-full flex items-center gap-3 text-left cursor-pointer disabled:opacity-60">
      <span className="w-10 h-6 rounded-full relative transition-colors shrink-0" style={{ background: on ? "var(--color-primary)" : "var(--color-border-strong)" }}>
        <span className="rounded-full bg-white absolute top-[3px] transition-all" style={{ width: 18, height: 18, left: on ? 19 : 3, boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
      </span>
      <span>
        <span className="block text-sm font-medium" style={{ color: "var(--color-text)" }}>{label}</span>
        <span className="block text-[11px]" style={{ color: "var(--color-muted)" }}>{hint}</span>
      </span>
    </button>
  );
}

function ReceiverGuide({ onClose }: { onClose: () => void }) {
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:3001` : "")).replace(/\/$/, "");
  const verify = `// Node.js — verify a Scana delivery
const crypto = require("crypto");
function verifyScana(rawBody, header, secret) {
  const parts = Object.fromEntries(header.split(",").map(p => p.split("=")));
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;
  const expected = crypto.createHmac("sha256", secret)
    .update(\`\${parts.t}.\${rawBody}\`).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
}`;
  const payload = `{
  "event": "support_case.created",
  "version": "2026-10-27",
  "mode": "test",
  "delivery_id": "…",            // also sent as Idempotency-Key
  "case": {
    "reference": "3F2A9C1B",
    "requested_action": "human_support_review",
    "safety_flag": null,
    "customer_description": "Water remains in the drum",
    "error_codes": ["5C"],
    "steps_completed": ["Cleaned the drain filter"],
    "likely_causes_unconfirmed": ["Blocked drain hose"],
    "summary": "…", "completeness": 83
  },
  "product": { "name": "…", "model": "WF45T6000AW", "category": "Washing Machine" },
  "customer": { "name": "…", "email": "…", "phone": "…" }
}`;
  const back = `POST ${apiBase}/v1/connect/webhooks/<connection-id>
X-Scana-Signature: t=<unix>,v1=<hmac of "t.body" with the same secret>

{ "event_id": "unique-id", "type": "case.updated",
  "case_id": "<case.id>", "external_id": "TCK-1042",
  "external_url": "https://helpdesk/…/1042", "status": "open" }`;
  const pre = "text-[11px] leading-relaxed p-3 rounded-xl overflow-x-auto";
  return (
    <Drawer open onClose={onClose} icon={Webhook} color="#0D9488" title="Receiver guide" subtitle="What Scana sends, and how to answer">
      <div className="rounded-2xl p-4 space-y-2 text-sm" style={box}>
        <FieldLabel>What you receive</FieldLabel>
        <p style={{ color: "var(--color-sub)" }}>A POST with JSON for each case the AI couldn&apos;t safely resolve. Headers: <code>X-Scana-Event</code>, <code>X-Scana-Delivery</code>, <code>Idempotency-Key</code>, <code>X-Scana-Mode</code>, <code>X-Scana-Signature</code>.</p>
        <pre className={pre} style={{ backgroundColor: "var(--color-bg)", color: "var(--color-text)" }}>{payload}</pre>
      </div>
      <div className="rounded-2xl p-4 space-y-2 text-sm" style={box}>
        <FieldLabel>Rules</FieldLabel>
        <ul className="space-y-1 text-xs" style={{ color: "var(--color-sub)" }}>
          <li>• Answer 2xx within 10 seconds. Other answers are retried after 1, 5, 15, 60 and 360 minutes.</li>
          <li>• Use <code>Idempotency-Key</code> to ignore repeats — a retry carries the same key.</li>
          <li>• 4xx answers (except 408/429) stop retries; fix and press Retry in Deliveries.</li>
          <li>• Optionally reply with <code>{`{"external_id":"TCK-1042","external_url":"…"}`}</code> to link the ticket.</li>
        </ul>
      </div>
      <div className="rounded-2xl p-4 space-y-2" style={box}>
        <FieldLabel>Verify the signature</FieldLabel>
        <pre className={pre} style={{ backgroundColor: "var(--color-bg)", color: "var(--color-text)" }}>{verify}</pre>
      </div>
      <div className="rounded-2xl p-4 space-y-2 text-xs" style={box}>
        <FieldLabel>Events you can send back</FieldLabel>
        <ul className="space-y-1" style={{ color: "var(--color-sub)" }}>
          <li>• <code>case.updated</code> with <code>status</code> — mapped to Scana&apos;s statuses (open, pending, scheduled, awaiting parts, in progress, solved, closed…). Unknown statuses are ignored, never guessed.</li>
          <li>• <code>appointment.scheduled</code> / <code>appointment.updated</code> with <code>{`{"appointment":{"start","end","technician"}}`}</code></li>
          <li>• <code>part.updated</code> with <code>{`{"part":{"name","part_number","status","eta"}}`}</code></li>
          <li>• <code>comment.added</code> with <code>comment</code> and <code>public: true</code> to show it to the customer</li>
          <li>• Add <code>occurred_at</code> (ISO time) so out-of-order events don&apos;t overwrite newer ones. Customers are emailed only for confirmed status, appointment, part and public-comment events.</li>
        </ul>
      </div>
      <div className="rounded-2xl p-4 space-y-2" style={box}>
        <FieldLabel>Send ticket status back (optional)</FieldLabel>
        <pre className={pre} style={{ backgroundColor: "var(--color-bg)", color: "var(--color-text)" }}>{back}</pre>
        <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>A status of closed/resolved/solved closes the Scana case. Each event_id is processed once.</p>
      </div>
    </Drawer>
  );
}

// ── Deliveries ──────────────────────────────────────────────────────────────

function DeliveriesTab({ onChange }: { onChange: () => void }) {
  const [list, setList] = useState<any[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    api.connect.deliveries().then((r) => setList(unwrap<any[]>(r) ?? [])).catch(() => setList([]));
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 20_000); return () => clearInterval(t); }, [load]);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id);
    try { await fn(); load(); onChange(); } finally { setBusy(null); }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: list?.length ?? 0 };
    for (const d of list ?? []) c[d.status] = (c[d.status] ?? 0) + 1;
    return c;
  }, [list]);
  const visible = (list ?? []).filter((d) => filter === "all" || d.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips value={filter} onChange={setFilter} options={[
          { value: "all", label: "All", count: counts.all },
          ...Object.entries(DELIVERY_STATUS).filter(([k]) => counts[k]).map(([k, m]) => ({ value: k, label: m.label, count: counts[k] })),
        ]} />
        <button onClick={load} className={secondaryButton} style={secondaryButtonStyle}><RefreshCw size={14} /> Refresh</button>
      </div>

      <Panel padded={false}>
        {list === null ? (
          <LoadingRows />
        ) : visible.length === 0 ? (
          <EmptyState icon={Send} title="Nothing here yet"
            body="When the AI prepares a case and a connection is active, it appears here — waiting for approval or on its way to your help desk." />
        ) : (
          <ul>
            {visible.map((d) => {
              const st = DELIVERY_STATUS[d.status] ?? DELIVERY_STATUS.queued;
              return (
                <li key={d.id} className="px-5 py-4 flex flex-col md:flex-row md:items-center gap-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold" style={{ color: "var(--color-primary)" }}>#{d.case?.reference ?? d.case_id.slice(0, 8)}</span>
                      <StatusPill label={st.label} color={st.color} bg={st.bg} icon={st.icon} />
                      {d.case?.safety_flag && <StatusPill label="Safety" color="#B91C1C" bg="#FEE2E2" icon={AlertTriangle} />}
                      {d.external && (
                        d.external.url
                          ? <a href={d.external.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold flex items-center gap-1" style={{ color: "var(--color-primary)" }}>Ticket {d.external.id} <ExternalLink size={11} /></a>
                          : <span className="text-xs" style={{ color: "var(--color-sub)" }}>Ticket {d.external.id}</span>
                      )}
                    </div>
                    <p className="text-sm mt-1 line-clamp-2" style={{ color: "var(--color-text)" }}>{d.case?.summary ?? "Case details unavailable"}</p>
                    <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>
                      {d.case?.customer_name ?? "Customer"} · {d.case?.completeness ?? 0}% complete · {d.attempts} attempt{d.attempts === 1 ? "" : "s"} · {when(d.delivered_at ?? d.updated_at)}
                      {d.last_error ? ` · ${d.last_error}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {d.status === "pending_approval" && (
                      <>
                        <button onClick={() => act(d.id, () => api.connect.approveDelivery(d.id))} disabled={busy === d.id} className={primaryButton} style={primaryButtonStyle}>
                          <Check size={14} /> Approve & send
                        </button>
                        <button onClick={() => act(d.id, () => api.connect.rejectDelivery(d.id))} disabled={busy === d.id} className={secondaryButton} style={secondaryButtonStyle}>
                          Don&apos;t send
                        </button>
                      </>
                    )}
                    {d.status === "failed" && (
                      <button onClick={() => act(d.id, () => api.connect.retryDelivery(d.id))} disabled={busy === d.id} className={secondaryButton} style={secondaryButtonStyle}>
                        <RefreshCw size={14} /> Retry
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}

// ── History & audit ─────────────────────────────────────────────────────────

function HistoryTab() {
  const [runs, setRuns] = useState<any[] | null>(null);
  const [audit, setAudit] = useState<any[] | null>(null);
  useEffect(() => {
    api.connect.syncRuns().then((r) => setRuns(unwrap<any[]>(r) ?? [])).catch(() => setRuns([]));
    api.connect.auditEvents().then((r) => setAudit(unwrap<any[]>(r) ?? [])).catch(() => setAudit([]));
  }, []);

  const runIcon = (s: string) => s === "succeeded" ? <CheckCircle2 size={15} color="#059669" /> : s === "failed" ? <XCircle size={15} color="#DC2626" /> : s === "partial" ? <AlertTriangle size={15} color="#D97706" /> : <Loader2 size={15} className="animate-spin" />;

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Panel padded={false} title="Sync history" subtitle="Imports and connection tests">
        {runs === null ? <LoadingRows rows={3} /> : runs.length === 0 ? (
          <p className="px-5 pb-5 text-sm" style={{ color: "var(--color-muted)" }}>No runs yet.</p>
        ) : (
          <ul>
            {runs.map((r) => (
              <li key={r.id} className="px-5 py-3 flex gap-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                <span className="mt-0.5">{runIcon(r.status)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
                    {r.type === "catalog_import" ? "Catalogue import" : r.type === "connection_test" ? "Connection test" : r.type}
                    {r.source_name ? <span style={{ color: "var(--color-muted)" }}> · {r.source_name}</span> : null}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>{when(r.started_at)}</p>
                  <div className="mt-1"><RunCounts counts={r.counts} /></div>
                  {r.errors?.length > 0 && <p className="text-[11px] mt-1" style={{ color: "#B91C1C" }}>{r.errors[0]}{r.errors.length > 1 ? ` (+${r.errors.length - 1} more)` : ""}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel padded={false} title="Audit log" subtitle="Who connected, changed, approved or removed what">
        {audit === null ? <LoadingRows rows={3} /> : audit.length === 0 ? (
          <p className="px-5 pb-5 text-sm" style={{ color: "var(--color-muted)" }}>No events yet.</p>
        ) : (
          <ul>
            {audit.map((a) => (
              <li key={a.id} className="px-5 py-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>
                  <span className="font-mono text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--color-surface)" }}>{a.action}</span>
                  <span style={{ color: "var(--color-sub)" }}> by {a.actor}</span>
                </p>
                <p className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>
                  {when(a.created_at)}
                  {a.metadata && Object.keys(a.metadata).length ? ` · ${Object.entries(a.metadata).map(([k, v]) => `${k}: ${String(v)}`).join(", ")}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
