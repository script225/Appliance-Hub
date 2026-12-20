"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2, FileDown, Copy, Check, ExternalLink, Image as ImageIcon, FileText, Film, Clock, Repeat,
  Package, Activity, ScanSearch, ThumbsUp, ThumbsDown, AlertTriangle,
} from "lucide-react";
import { api, fetchAuthedBlob } from "@/lib/api-client";
import { Panel, FieldLabel, StatusPill, EmptyState } from "@/components/dashboard/ui";
import { secondaryButton, secondaryButtonStyle } from "@/components/dashboard/page-header";

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}
const when = (v: string) => new Date(v).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const SOURCE: Record<string, string> = { ai_chat: "AI chat", customer: "Customer", helpdesk: "Help desk", technician: "Technician", scana: "Scana" };

/** Repair-journey section for the Support Cases drawer. */
export function TeamCaseJourney({ caseId }: { caseId: string }) {
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setData(null);
    api.journey.teamCase(caseId).then((r) => setData(unwrap(r))).catch(() => setData(false));
  }, [caseId]);

  const open = async (path: string, key: string, download = false) => {
    setBusy(key);
    try {
      const { url, filename } = await fetchAuthedBlob(path);
      if (download) {
        const a = document.createElement("a");
        a.href = url;
        a.download = filename ?? "file";
        a.click();
      } else {
        window.open(url, "_blank", "noopener");
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } finally {
      setBusy(null);
    }
  };

  const box = { backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" } as const;
  if (data === null) return <div className="rounded-2xl p-4 flex items-center gap-2 text-sm" style={box}><Loader2 size={14} className="animate-spin" /> Loading repair journey…</div>;
  if (data === false) return null;

  return (
    <>
      <div className="rounded-2xl p-4 space-y-3" style={box}>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel>Repair journey</FieldLabel>
          <StatusPill label={data.status_label} color="#4338CA" bg="#EEF2FF" />
        </div>
        {data.customer_confirmed_fixed !== null && (
          <p className="text-xs flex items-center gap-1.5 font-semibold" style={{ color: data.customer_confirmed_fixed ? "#047857" : "#B91C1C" }}>
            {data.customer_confirmed_fixed ? <ThumbsUp size={12} /> : <ThumbsDown size={12} />}
            {data.customer_confirmed_fixed ? "Customer confirmed it's fixed" : "Customer says it's still broken — repeat failure"}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2 text-xs" style={{ color: "var(--color-sub)" }}>
          <p>Purchase date: <b style={{ color: "var(--color-text)" }}>{data.purchase_date ?? "—"}</b></p>
          <p>Serial: <b className="font-mono" style={{ color: "var(--color-text)" }}>{data.serial_number ?? "—"}</b></p>
          {data.prior_case_refs?.length > 0 && <p className="col-span-2">Earlier cases: {data.prior_case_refs.join(", ")}</p>}
          {data.helpdesk && (
            <p className="col-span-2">Help-desk ticket: {data.helpdesk.url
              ? <a href={data.helpdesk.url} target="_blank" rel="noopener noreferrer" className="font-semibold inline-flex items-center gap-1" style={{ color: "var(--color-primary)" }}>{data.helpdesk.id} <ExternalLink size={10} /></a>
              : <b>{data.helpdesk.id}</b>}</p>
          )}
          {data.delivery?.status === "failed" && (
            <p className="col-span-2 flex items-center gap-1" style={{ color: "#B91C1C" }}><AlertTriangle size={12} /> Delivery to help desk failed: {data.delivery.last_error}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => open(`/v1/journey/cases/${caseId}/claim-packet`, "packet", true)} disabled={busy === "packet"} className={secondaryButton} style={secondaryButtonStyle}>
            {busy === "packet" ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} Claim packet (PDF)
          </button>
          {data.tracking_url && (
            <button onClick={async () => { await navigator.clipboard.writeText(data.tracking_url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              className={secondaryButton} style={secondaryButtonStyle}>
              {copied ? <Check size={14} /> : <Copy size={14} />} Customer tracking link
            </button>
          )}
        </div>
        <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>The claim packet collects evidence for the warranty owner. It does not decide coverage.</p>
      </div>

      <div className="rounded-2xl p-4" style={box}>
        <FieldLabel>Evidence ({data.evidence.length})</FieldLabel>
        {data.evidence.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--color-muted)" }}>The customer hasn&apos;t added photos or a receipt yet. They can from their tracking link.</p>
        ) : (
          <ul className="space-y-1.5">
            {data.evidence.map((e: any) => (
              <li key={e.id}>
                <button onClick={() => open(`/v1/journey/cases/${caseId}/evidence/${e.id}`, e.id)} disabled={busy === e.id}
                  className="w-full flex items-center gap-2 text-sm text-left cursor-pointer hover:underline" style={{ color: "var(--color-text)" }}>
                  {busy === e.id ? <Loader2 size={14} className="animate-spin" /> : e.kind === "photo" ? <ImageIcon size={14} /> : e.kind === "video" ? <Film size={14} /> : <FileText size={14} />}
                  <span className="flex-1 truncate">{e.name}</span>
                  <span className="text-[11px]" style={{ color: "var(--color-muted)" }}>{Math.round(e.size / 1024)} KB</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl p-4" style={box}>
        <FieldLabel>Timeline</FieldLabel>
        <ol className="space-y-3">
          {data.events.map((e: any) => (
            <li key={e.id} className="text-sm">
              <p style={{ color: "var(--color-text)" }}>
                <b>{e.title}</b>{!e.visible_to_customer && <span className="text-[10px] ml-1.5 px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-muted)" }}>internal</span>}
              </p>
              {e.detail && <p className="text-xs mt-0.5" style={{ color: "var(--color-sub)" }}>{e.detail}</p>}
              <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>{SOURCE[e.source] ?? e.source} · {when(e.occurred_at)}</p>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

/** P2 service intelligence for Analytics. */
export function ServiceOps({ days = 90 }: { days?: number }) {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api.journey.serviceOps(days).then((r) => setData(unwrap(r))).catch(() => setData(false)); }, [days]);
  if (data === null || data === false || data.empty) return null;

  const tile = (Icon: typeof Clock, label: string, value: React.ReactNode, hint: string, tone = "#6366F1") => (
    <div className="rounded-xl p-3" style={{ backgroundColor: "var(--color-bg)" }}>
      <Icon size={14} style={{ color: tone }} />
      <p className="text-lg font-bold mt-1" style={{ color: "var(--color-text)" }}>{value ?? "—"}</p>
      <p className="text-[11px] font-medium" style={{ color: "var(--color-sub)" }}>{label}</p>
      <p className="text-[10px]" style={{ color: "var(--color-muted)" }}>{hint}</p>
    </div>
  );
  const pct = (v: number | null) => (v === null || v === undefined ? "—" : `${v}%`);

  return (
    <Panel className="mb-4" title="Service operations" subtitle={`Last ${data.period_days} days · measured on real outcomes, not chat volume`}
      actions={<Link href="/dashboard/cases" className="text-xs font-semibold" style={{ color: "var(--color-primary)" }}>Open cases →</Link>}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tile(Activity, "Fixed by guidance", pct(data.guided_resolution_rate), "Customer confirmed, no case needed", "#059669")}
        {tile(Repeat, "Repeat contacts", pct(data.repeat_contact_rate), `${data.repeat_contacts} within 30 days`, "#D97706")}
        {tile(Repeat, "Repeat visits", pct(data.repeat_visit_rate), `${data.repeat_visits} of ${data.completed_repairs} repairs`, "#DC2626")}
        {tile(Clock, "Median time to resolve", data.median_days_to_resolution === null ? "—" : `${data.median_days_to_resolution} d`, "Cases the team resolved")}
        {tile(ThumbsUp, "Customer says fixed", pct(data.customer_confirmed_fixed_rate), "Of customers who answered", "#059669")}
        {tile(Package, "Parts delayed", data.parts_delay_count, "Not delivered after 7 days", "#9333EA")}
        {tile(AlertTriangle, "Stale cases", data.sync.stale_cases, `No help-desk update in ${data.sync.stale_after_days}+ days`, "#DC2626")}
        {tile(ScanSearch, "Exact model matches", pct(data.model_resolution.exact_rate), `${data.model_resolution.total} lookups · ${pct(data.model_resolution.corrected_rate)} corrected`, "#0891B2")}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-4">
        <div>
          <FieldLabel>Open cases by age ({data.open_cases})</FieldLabel>
          {(() => {
            const rows = [["Under 3 days", data.ageing.under_3_days, "#10B981"], ["3–7 days", data.ageing.days_3_to_7, "#F59E0B"], ["8–14 days", data.ageing.days_8_to_14, "#F97316"], ["Over 14 days", data.ageing.over_14_days, "#EF4444"]] as const;
            const max = Math.max(1, ...rows.map((r) => r[1]));
            return rows.map(([label, n, color]) => (
              <div key={label} className="flex items-center gap-2 text-xs mb-1.5">
                <span className="w-24" style={{ color: "var(--color-sub)" }}>{label}</span>
                <span className="flex-1 h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-surface)" }}>
                  <span className="block h-full rounded-full" style={{ width: `${(n / max) * 100}%`, backgroundColor: color }} />
                </span>
                <span className="w-6 text-right font-semibold" style={{ color: "var(--color-text)" }}>{n}</span>
              </div>
            ));
          })()}
        </div>
        <div>
          <FieldLabel>Needs a nudge</FieldLabel>
          {data.sync.stale.length === 0 && data.parts_delays.length === 0 ? (
            <EmptyState icon={Check} title="Nothing stuck" body="No stale help-desk cases or delayed parts orders." />
          ) : (
            <ul className="space-y-1.5 text-xs">
              {data.sync.stale.slice(0, 5).map((c: any) => (
                <li key={c.id} className="flex justify-between gap-2" style={{ color: "var(--color-text)" }}>
                  <span className="truncate">Case {c.reference} · {c.product}</span>
                  <span style={{ color: "#B91C1C" }}>no update since {new Date(c.last_update).toLocaleDateString()}</span>
                </li>
              ))}
              {data.parts_delays.slice(0, 5).map((o: any) => (
                <li key={o.id} className="flex justify-between gap-2" style={{ color: "var(--color-text)" }}>
                  <span className="truncate">Parts order {o.reference} · {o.product}</span>
                  <span style={{ color: "#9333EA" }}>{o.status}, {o.days_open} days</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}
