"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp, TrendingDown, Minus, FlaskConical, Loader2, CheckCircle2, AlertCircle, CircleDashed,
  BookOpen, Box, History, ShieldAlert, Search, AlertTriangle, ClipboardList,
} from "lucide-react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/hooks";
import { Panel, EmptyState, StatusPill, FieldLabel } from "@/components/dashboard/ui";
import { primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

// ── Q. Recurring faults ─────────────────────────────────────────────────────

export function RecurringFaults({ days = 90 }: { days?: number }) {
  const { user } = useAuth();
  const businessId = user?.business_id;
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!businessId) return;
    api.insights.faults(businessId, days).then((r) => setData(unwrap(r))).catch(() => setData(null));
  }, [businessId, days]);

  const faults: any[] = data?.faults ?? [];
  return (
    <Panel padded={false} className="mb-4" title="Recurring faults"
      subtitle={data ? `${data.reports_analysed} reports · last ${data.period_days} days · claims, repairs and AI cases` : "Analysing reports…"}>
      {faults.length === 0 ? (
        <EmptyState icon={TrendingUp} title="No recurring patterns yet"
          body="A fault shows up here once at least two reports for the same product share a symptom or error code." />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: "var(--color-bg)", borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }}>
                  {["Product", "Problem", "Reports", "Trend", "Example"].map((h) => (
                    <th key={h} className="text-left px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {faults.slice(0, 12).map((f) => {
                  const up = f.change !== null && f.change > 0;
                  const down = f.change !== null && f.change < 0;
                  return (
                    <tr key={`${f.appliance_id}-${f.kind}-${f.key}`} style={{ borderBottom: "1px solid var(--color-border)" }}>
                      <td className="px-5 py-3">
                        <Link href={`/dashboard/appliances/${f.appliance_id}`} className="font-medium" style={{ color: "var(--color-text)" }}>{f.appliance_name}</Link>
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill label={f.label} color={f.kind === "error_code" ? "#4338CA" : "#B45309"} bg={f.kind === "error_code" ? "#EEF2FF" : "#FEF3C7"} />
                      </td>
                      <td className="px-5 py-3 font-bold" style={{ color: "var(--color-text)" }}>{f.count}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: up ? "#DC2626" : down ? "#059669" : "var(--color-muted)" }}>
                          {up ? <TrendingUp size={13} /> : down ? <TrendingDown size={13} /> : <Minus size={13} />}
                          {f.change === null ? "New" : `${f.change > 0 ? "+" : ""}${f.change}%`}
                        </span>
                      </td>
                      <td className="px-5 py-3 max-w-xs">
                        <p className="text-xs line-clamp-2" style={{ color: "var(--color-sub)" }}>{f.examples?.[0] ?? "—"}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-[11px]" style={{ color: "var(--color-muted)" }}>{data?.note}</p>
        </>
      )}
    </Panel>
  );
}

// ── I. Documentation test run ───────────────────────────────────────────────

export function DocTestPanel({ applianceId }: { applianceId: string }) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setResult(unwrap(await api.insights.docTest(applianceId)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The test run failed");
    } finally {
      setRunning(false);
    }
  };

  const conf = {
    strong: { label: "Covered", color: "#047857", bg: "#D1FAE5", icon: CheckCircle2 },
    weak:   { label: "Weak match", color: "#B45309", bg: "#FEF3C7", icon: CircleDashed },
    none:   { label: "Not covered", color: "#B91C1C", bg: "#FEE2E2", icon: AlertCircle },
  } as const;

  return (
    <Panel className="mt-6" padded={false} title={<span className="flex items-center gap-2"><FlaskConical size={15} style={{ color: "var(--color-primary)" }} /> Test my manual</span>}
      subtitle="Scana writes realistic owner questions and checks whether your documents can answer them"
      actions={
        <button onClick={run} disabled={running} className={`${primaryButton} disabled:opacity-60`} style={primaryButtonStyle}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <FlaskConical size={14} />} {running ? "Testing…" : result ? "Run again" : "Run test"}
        </button>
      }>
      {error && <p className="px-5 pb-4 text-sm" style={{ color: "#DC2626" }}>{error}</p>}
      {!result ? (
        !error && <p className="px-5 pb-5 text-sm" style={{ color: "var(--color-muted)" }}>
          Takes about a minute. Questions your documents can&apos;t answer are added to &quot;Questions your manuals couldn&apos;t answer&quot; below.
        </p>
      ) : (
        <>
          <div className="px-5 pb-4 flex items-center gap-4">
            <p className="text-3xl font-bold" style={{ color: (result.coverage ?? 0) >= 75 ? "#059669" : (result.coverage ?? 0) >= 50 ? "#D97706" : "#DC2626" }}>
              {result.coverage ?? 0}%
            </p>
            <p className="text-sm" style={{ color: "var(--color-sub)" }}>
              {result.covered} of {result.tested} questions have a matching passage in your documents.
            </p>
          </div>
          <ul>
            {result.results.map((r: any) => {
              const c = conf[r.confidence as keyof typeof conf] ?? conf.none;
              return (
                <li key={r.question} className="px-5 py-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{r.question}</p>
                      {r.best_match && (
                        <p className="text-xs mt-1 line-clamp-2" style={{ color: "var(--color-muted)" }}>
                          p.{r.best_match.page}: “{r.best_match.text}”
                        </p>
                      )}
                    </div>
                    <StatusPill label={c.label} color={c.color} bg={c.bg} icon={c.icon} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="px-5 py-3 text-[11px]" style={{ color: "var(--color-muted)" }}>{result.note}</p>
        </>
      )}
    </Panel>
  );
}

// ── J. Technician brief ─────────────────────────────────────────────────────

export function TechnicianBrief({ repairRequestId }: { repairRequestId: string }) {
  const [brief, setBrief] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.insights.technicianBrief(repairRequestId)
      .then((r) => setBrief(unwrap(r)))
      .catch(() => setBrief(null))
      .finally(() => setLoading(false));
  }, [repairRequestId]);

  const box = { backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" } as const;
  if (loading) {
    return <div className="rounded-2xl p-4 flex items-center gap-2 text-sm" style={box}><Loader2 size={14} className="animate-spin" /> Preparing technician brief…</div>;
  }
  if (!brief) return null;

  return (
    <div className="rounded-2xl p-4 space-y-4" style={{ ...box, borderColor: "#C7D2FE" }}>
      <div className="flex items-center gap-2">
        <ClipboardList size={16} style={{ color: "var(--color-primary)" }} />
        <p className="font-bold text-sm" style={{ color: "var(--color-text)" }}>Technician brief</p>
      </div>

      {brief.active_recalls?.length > 0 && (
        <div className="rounded-xl p-3 flex gap-2" style={{ backgroundColor: "#FEF2F2" }}>
          <ShieldAlert size={14} color="#DC2626" className="shrink-0 mt-0.5" />
          <p className="text-xs" style={{ color: "#991B1B" }}>
            <b>{brief.active_recalls[0].title}.</b> {brief.active_recalls[0].remedy}
          </p>
        </div>
      )}

      {brief.from_chat ? (
        <div>
          <FieldLabel>From the customer&apos;s chat</FieldLabel>
          {brief.from_chat.safety_flag && (
            <p className="text-xs font-semibold mb-1 flex items-center gap-1" style={{ color: "#B91C1C" }}>
              <AlertTriangle size={12} /> Safety stop: {String(brief.from_chat.safety_flag).replace(/_/g, " ")}
            </p>
          )}
          {brief.from_chat.summary && <p className="text-sm" style={{ color: "var(--color-text)" }}>{brief.from_chat.summary}</p>}
          {brief.from_chat.error_codes?.length > 0 && (
            <p className="text-xs mt-1.5" style={{ color: "var(--color-sub)" }}>Codes: <b className="font-mono">{brief.from_chat.error_codes.join(", ")}</b></p>
          )}
          {brief.from_chat.steps_tried?.length > 0 && (
            <p className="text-xs mt-1" style={{ color: "var(--color-sub)" }}>Already tried: {brief.from_chat.steps_tried.join("; ")}</p>
          )}
        </div>
      ) : (
        <p className="text-xs" style={{ color: "var(--color-muted)" }}>This job wasn&apos;t booked through the AI chat, so there&apos;s no chat history.</p>
      )}

      <div>
        <FieldLabel>Relevant manual passages</FieldLabel>
        {brief.manual_excerpts?.length ? (
          <ul className="space-y-2">
            {brief.manual_excerpts.map((e: any, i: number) => (
              <li key={i} className="flex gap-2 text-xs" style={{ color: "var(--color-sub)" }}>
                <BookOpen size={12} className="shrink-0 mt-0.5" style={{ color: "var(--color-muted)" }} />
                <span><b>p.{e.page}</b> {String(e.text).slice(0, 240)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-xs" style={{ color: "var(--color-muted)" }}>No matching passage in the uploaded manuals.</p>}
      </div>

      {brief.compatible_parts?.length > 0 && (
        <div>
          <FieldLabel>Confirmed compatible parts</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {brief.compatible_parts.map((p: any) => (
              <span key={p.id} className="flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg"
                style={{ backgroundColor: p.in_stock ? "#F3E8FF" : "var(--color-surface)", color: p.in_stock ? "#7E22CE" : "var(--color-muted)" }}>
                <Box size={11} /> {p.name}{p.part_number ? ` #${p.part_number}` : ""}{p.in_stock ? "" : " (out of stock)"}
              </span>
            ))}
          </div>
        </div>
      )}

      {brief.similar_past_repairs?.length > 0 && (
        <div>
          <FieldLabel>Similar past repairs on this product</FieldLabel>
          <ul className="space-y-1.5">
            {brief.similar_past_repairs.map((r: any, i: number) => (
              <li key={i} className="flex gap-2 text-xs" style={{ color: "var(--color-sub)" }}>
                <History size={12} className="shrink-0 mt-0.5" style={{ color: "var(--color-muted)" }} />
                <span>{r.issue}{r.notes ? ` → ${r.notes}` : ""}{r.cost ? ` ($${Number(r.cost).toFixed(0)})` : ""}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ── E. Compatibility checker ────────────────────────────────────────────────

export function CompatibilityChecker() {
  const { user } = useAuth();
  const businessId = user?.business_id;
  const [model, setModel] = useState("");
  const [part, setPart] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || !model.trim()) return;
    setLoading(true);
    try {
      setResult(unwrap(await api.insights.compatibility(businessId, model, part || undefined)));
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" } as const;
  return (
    <Panel className="mb-5" title="Compatibility check" subtitle="Which of your parts are confirmed to fit a model — the same check the AI runs before suggesting a part">
      <form onSubmit={check} className="flex flex-col md:flex-row gap-3">
        <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Model number, e.g. WF45T6000AW"
          className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200" style={inputStyle} />
        <input value={part} onChange={(e) => setPart(e.target.value)} placeholder="Part (optional), e.g. gasket"
          className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200" style={inputStyle} />
        <button type="submit" disabled={loading || !model.trim()} className={`${primaryButton} justify-center disabled:opacity-50`} style={primaryButtonStyle}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Check
        </button>
      </form>
      {result && (
        <div className="mt-4 grid md:grid-cols-2 gap-4">
          <div>
            <FieldLabel>Confirmed fits ({result.exact.length})</FieldLabel>
            {result.exact.length ? (
              <ul className="space-y-1.5">
                {result.exact.map((p: any) => (
                  <li key={p.id} className="flex items-center gap-2 text-sm">
                    <CheckCircle2 size={14} color="#059669" />
                    <span className="flex-1" style={{ color: "var(--color-text)" }}>{p.name}{p.part_number ? <span className="font-mono text-xs" style={{ color: "var(--color-muted)" }}> #{p.part_number}</span> : null}</span>
                    <span className="text-xs" style={{ color: p.in_stock ? "#059669" : "#DC2626" }}>{p.in_stock ? "In stock" : "Out of stock"}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm" style={{ color: "var(--color-muted)" }}>No part lists {result.model} as compatible.</p>}
          </div>
          <div>
            <FieldLabel>No compatibility data ({result.unverified.length})</FieldLabel>
            {result.unverified.length ? (
              <>
                <ul className="space-y-1.5">
                  {result.unverified.slice(0, 6).map((p: any) => (
                    <li key={p.id} className="flex items-center gap-2 text-sm">
                      <CircleDashed size={14} color="#D97706" />
                      <span style={{ color: "var(--color-sub)" }}>{p.name}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] mt-2" style={{ color: "var(--color-muted)" }}>
                  Add &quot;Compatible models&quot; to these parts so the AI can recommend them with confidence.
                </p>
              </>
            ) : <p className="text-sm" style={{ color: "var(--color-muted)" }}>Every matching part has compatibility data.</p>}
          </div>
        </div>
      )}
    </Panel>
  );
}
