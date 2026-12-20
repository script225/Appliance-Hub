"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  FileClock, Search, ShoppingBag, ShieldCheck, FileText, Wrench, CheckCircle2,
  Sparkles, ClipboardCheck, ShieldAlert, CalendarClock, AlertCircle, type LucideIcon,
} from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";
import { Panel, EmptyState, StatusPill } from "@/components/dashboard/ui";
import { ApplianceImage } from "@/components/dashboard/appliance-image";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/hooks";

const EVENT_ICON: Record<string, { icon: LucideIcon; color: string }> = {
  purchase:    { icon: ShoppingBag,    color: "#6366F1" },
  warranty:    { icon: ShieldCheck,    color: "#059669" },
  claim:       { icon: FileText,       color: "#EF4444" },
  repair:      { icon: Wrench,         color: "#D97706" },
  repair_done: { icon: CheckCircle2,   color: "#059669" },
  case:        { icon: ClipboardCheck, color: "#7C3AED" },
};

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

export default function ProductRecordsPage() {
  const { user } = useAuth();
  const businessId = user?.business_id;
  const [mode, setMode] = useState<"serial" | "email">("serial");
  const [query, setQuery] = useState("");
  const [units, setUnits] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || !query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = unwrap<{ units: any[] }>(await api.insights.productRecord(businessId, mode === "serial" ? { serial: query } : { email: query }));
      setUnits(res?.units ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setUnits(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>
      <PageHeader
        icon={FileClock}
        title="Product Records"
        subtitle="The full life of one unit — purchase, warranty, claims, repairs, AI support, recalls and upkeep — in one timeline."
        color="#0891B2"
      />

      <Panel className="mb-6">
        <form onSubmit={search} className="flex flex-col md:flex-row gap-3">
          <div className="flex gap-1 p-1 rounded-xl shrink-0" style={{ backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
            {(["serial", "email"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)}
                className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
                style={{ background: mode === m ? "var(--scana-gradient)" : "transparent", color: mode === m ? "#FFFFFF" : "var(--color-muted)" }}>
                {m === "serial" ? "Serial number" : "Customer email"}
              </button>
            ))}
          </div>
          <label className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl focus-within:ring-2 focus-within:ring-indigo-200"
            style={{ backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
            <Search size={15} style={{ color: "var(--color-muted)" }} />
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={mode === "serial" ? "e.g. 0A1B2CDE345678" : "customer@example.com"}
              type={mode === "email" ? "email" : "text"}
              className="flex-1 bg-transparent outline-none text-sm" style={{ color: "var(--color-text)" }} />
          </label>
          <button type="submit" disabled={loading || !query.trim()} className={`${primaryButton} justify-center disabled:opacity-50`} style={primaryButtonStyle}>
            {loading ? "Searching…" : "Find record"}
          </button>
        </form>
      </Panel>

      {error && <Panel><EmptyState icon={AlertCircle} title="Couldn't search" body={error} /></Panel>}

      {units === null && !error ? (
        <Panel>
          <EmptyState icon={FileClock} title="Look up a product"
            body="Search by the serial number from a warranty registration, or by the customer's email, to see everything Scana knows about their appliance." />
        </Panel>
      ) : units && units.length === 0 ? (
        <Panel><EmptyState icon={Search} title="No record found" body="Nothing in Scana matches that serial number or email yet." /></Panel>
      ) : (
        <div className="space-y-6">
          {units?.map((u, i) => (
            <motion.div key={u.appliance_id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="grid lg:grid-cols-[320px_1fr] gap-4">
              {/* Unit card */}
              <div className="space-y-4">
                <Panel padded={false} className="overflow-hidden">
                  <div className="relative aspect-[16/10]">
                    <ApplianceImage appliance={u} className="w-full h-full" />
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: u.color ?? "var(--color-primary)" }}>{u.category}</p>
                    <p className="font-bold" style={{ color: "var(--color-text)" }}>{u.appliance_name}</p>
                    <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                      {[u.model, u.serial_number ? `Serial ${u.serial_number}` : null].filter(Boolean).join(" · ")}
                    </p>
                    {u.owner && <p className="text-sm mt-3" style={{ color: "var(--color-sub)" }}>Owner: {u.owner.name} · {u.owner.email}</p>}
                    <div className="mt-3">
                      {u.warranty ? (
                        <StatusPill
                          label={u.warranty.active === false ? "Warranty expired" : u.warranty.expires ? `Warranty until ${new Date(u.warranty.expires).toLocaleDateString()}` : "Warranty registered"}
                          color={u.warranty.active === false ? "#B91C1C" : "#047857"} bg={u.warranty.active === false ? "#FEE2E2" : "#D1FAE5"} icon={ShieldCheck} />
                      ) : <StatusPill label="No warranty on file" color="#475569" bg="#F1F5F9" />}
                    </div>
                  </div>
                </Panel>

                {u.recalls?.length > 0 && (
                  <div className="rounded-2xl p-4" style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA" }}>
                    {u.recalls.map((r: any) => (
                      <div key={r.id} className="flex gap-2.5">
                        <ShieldAlert size={16} color="#DC2626" className="shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-bold" style={{ color: "#B91C1C" }}>{r.title}</p>
                          <p className="text-xs mt-0.5" style={{ color: "#991B1B" }}>{r.remedy}</p>
                          {r.limited_to_serials && !u.serial_number && (
                            <p className="text-[11px] mt-1" style={{ color: "#991B1B" }}>Only some serials are affected — serial unknown.</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {u.maintenance?.length > 0 && (
                  <Panel title="Upkeep" subtitle="From the manual and your team">
                    <ul className="space-y-2">
                      {u.maintenance.map((m: any) => (
                        <li key={m.id} className="flex items-start gap-2 text-sm">
                          <CalendarClock size={14} className="shrink-0 mt-0.5" style={{ color: "var(--color-muted)" }} />
                          <span style={{ color: "var(--color-text)" }}>{m.title} <span style={{ color: "var(--color-muted)" }}>· {m.frequency}</span></span>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                )}
              </div>

              {/* Timeline */}
              <Panel title="History" subtitle={`${u.events.length} event${u.events.length === 1 ? "" : "s"} recorded in Scana`}>
                {u.gaps?.length > 0 && (
                  <div className="rounded-xl p-3 mb-4 text-xs space-y-1" style={{ backgroundColor: "#FFFBEB", color: "#92400E" }}>
                    {u.gaps.map((g: string) => <p key={g}>• {g}</p>)}
                  </div>
                )}
                {u.events.length === 0 ? (
                  <p className="text-sm" style={{ color: "var(--color-muted)" }}>No events yet.</p>
                ) : (
                  <ol className="relative">
                    {u.events.map((ev: any, j: number) => {
                      const meta = EVENT_ICON[ev.type] ?? { icon: Sparkles, color: "#6366F1" };
                      return (
                        <li key={j} className="relative flex gap-3 pb-5 last:pb-0">
                          {j < u.events.length - 1 && <span className="absolute left-4 top-9 bottom-0 w-px" style={{ backgroundColor: "var(--color-border)" }} />}
                          <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: meta.color + "18" }}>
                            <meta.icon size={14} style={{ color: meta.color }} />
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{ev.title}</p>
                              {ev.status && <span className="text-[11px] px-2 py-0.5 rounded-full capitalize" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-sub)" }}>{String(ev.status).replace(/_/g, " ")}</span>}
                            </div>
                            {ev.detail && <p className="text-sm mt-0.5 line-clamp-2" style={{ color: "var(--color-sub)" }}>{ev.detail}</p>}
                            <p className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>
                              {new Date(ev.at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })} · {ev.source}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Panel>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
