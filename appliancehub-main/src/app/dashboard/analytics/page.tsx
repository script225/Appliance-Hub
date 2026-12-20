"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck, ScanLine, BarChart3, CheckCircle2, BookOpen, FileText, Upload, type LucideIcon,
  Sparkles, ClipboardCheck, HelpCircle, X, AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { Panel, StatTile, StatGrid, EmptyState } from "@/components/dashboard/ui";
import { ApplianceImage } from "@/components/dashboard/appliance-image";
import { RecurringFaults } from "@/components/dashboard/insight-panels";
import { ServiceOps } from "@/components/dashboard/journey-panels";
import { useAuth } from "@/lib/hooks";
import { api } from "@/lib/api-client";

const PERIOD_LABELS = ["7d", "30d", "90d"] as const;
type Period = (typeof PERIOD_LABELS)[number];
const PERIOD_DAYS: Record<Period, number> = { "7d": 7, "30d": 30, "90d": 90 };

function unwrap<T>(response: unknown): T {
  const r = response as { data?: T };
  return (r?.data ?? response) as T;
}

function pickNumber(obj: Record<string, unknown> | null | undefined, keys: string[], fallback = 0): number {
  if (!obj) return fallback;
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === "number" && !Number.isNaN(v)) return v;
    if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  }
  return fallback;
}

function pickSeries(obj: Record<string, unknown> | null | undefined, keys: string[]): number[] {
  if (!obj) return [];
  for (const key of keys) {
    const v = obj[key];
    if (!Array.isArray(v) || v.length === 0) continue;
    if (typeof v[0] === "number") return v as number[];
    if (typeof v[0] === "object" && v[0] !== null) {
      return (v as Record<string, unknown>[]).map(
        (d) => pickNumber(d, ["count", "value", "total", "scans", "claims"], 0)
      );
    }
  }
  return [];
}

function formatActivityLabel(activity: Record<string, unknown>): string {
  return (
    (typeof activity.description === "string" && activity.description) ||
    (typeof activity.text === "string" && activity.text) ||
    (typeof activity.message === "string" && activity.message) ||
    (typeof activity.title === "string" && activity.title) ||
    (typeof activity.type === "string" && activity.type) ||
    "Activity"
  );
}

function formatActivityTime(activity: Record<string, unknown>): string {
  const raw =
    activity.timestamp ??
    activity.created_at ??
    activity.createdAt ??
    activity.time;
  if (!raw) return "";
  const d = new Date(String(raw));
  return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleString();
}

// ── SVG sparkline area chart ──────────────────────────────────────────
function AreaChart({
  data, color, width = 560, height = 120,
}: { data: number[]; color: string; width?: number; height?: number }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center text-xs" style={{ height, color: "var(--color-muted)" }}>
        No data for this period
      </div>
    );
  }

  const max = Math.max(...data, 1);
  const pad = { top: 10, bottom: 20, left: 0, right: 0 };
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;
  const step = cw / (data.length - 1 || 1);

  const pts = data.map((v, i) => ({
    x: pad.left + i * step,
    y: pad.top + ch - (v / max) * ch,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x},${height - pad.bottom} L ${pts[0].x},${height - pad.bottom} Z`;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`grad-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#grad-${color.replace("#", "")})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={i === data.length - 1 ? 4 : 2.5}
          fill={color}
          stroke="white"
          strokeWidth={i === data.length - 1 ? 2 : 1}
        />
      ))}
    </svg>
  );
}

const BAR_COLORS = ["#6366F1", "#DB2777", "#0891B2", "#D97706", "#059669", "#9333EA"];

const ACTIVITY_ICON: Record<string, { icon: LucideIcon; color: string }> = {
  claim:   { icon: FileText,     color: "#EF4444" },
  scan:    { icon: ScanLine,     color: "#0891B2" },
  resolve: { icon: CheckCircle2, color: "#059669" },
  upload:  { icon: Upload,       color: "#7C3AED" },
};

/** Daily stacked bars: green = fixed by AI, amber = handed to the team. */
function OutcomeBars({ daily }: { daily: { date: string; resolved: number; escalated: number }[] }) {
  const max = Math.max(1, ...daily.map((d) => d.resolved + d.escalated));
  return (
    <div>
      <div className="flex items-end gap-[3px] h-28">
        {daily.map((d) => {
          const total = d.resolved + d.escalated;
          return (
            <div key={d.date} className="flex-1 flex flex-col justify-end h-full" title={`${d.date}: ${d.resolved} fixed, ${d.escalated} to team`}>
              <div className="rounded-t-sm" style={{ height: `${(d.escalated / max) * 100}%`, backgroundColor: "#F59E0B" }} />
              <div className={total && !d.escalated ? "rounded-t-sm" : ""} style={{ height: `${(d.resolved / max) * 100}%`, backgroundColor: "#10B981" }} />
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-3 text-[11px]" style={{ color: "var(--color-muted)" }}>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "#10B981" }} /> Fixed by AI</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "#F59E0B" }} /> Handed to team</span>
      </div>
    </div>
  );
}

function trendHint(value: number, suffix: string): string | undefined {
  if (Number.isNaN(value)) return undefined;
  return `${value > 0 ? "+" : ""}${value}% ${suffix}`;
}

export default function AnalyticsPage() {
  const { user, isAuthenticated } = useAuth();
  const businessId = user?.business_id;

  const [period, setPeriod] = useState<Period>("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dashboardStats, setDashboardStats] = useState<Record<string, unknown> | null>(null);
  const [activityStats, setActivityStats] = useState<Record<string, unknown> | null>(null);
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [appliances, setAppliances] = useState<Record<string, unknown>[]>([]);
  const [activities, setActivities] = useState<Record<string, unknown>[]>([]);
  const [outcomes, setOutcomes] = useState<Record<string, any> | null>(null);
  const [gaps, setGaps] = useState<Record<string, any>[]>([]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!businessId || !isAuthenticated) return;

      const days = PERIOD_DAYS[period];

      try {
        setLoading(true);
        setError(null);

        const [
          statsRes,
          summaryRes,
          appliancesRes,
          activityStatsRes,
          activitiesRes,
          recentRes,
          outcomesRes,
          gapsRes,
        ] = await Promise.allSettled([
          api.dashboard.getStats(businessId),
          api.dashboard.getSummary(businessId),
          api.dashboard.getAppliances(businessId, 100),
          api.activities.getStats(businessId, days),
          api.activities.getByBusiness(businessId, 50, 0),
          api.dashboard.getRecentActivity(businessId, 20),
          api.cases.metrics(businessId, days),
          api.cases.gaps(businessId),
        ]);

        if (outcomesRes.status === "fulfilled") setOutcomes(unwrap<Record<string, any>>(outcomesRes.value) ?? null);
        if (gapsRes.status === "fulfilled") {
          const list = unwrap<unknown>(gapsRes.value);
          setGaps(Array.isArray(list) ? (list as Record<string, any>[]) : []);
        }

        if (statsRes.status === "fulfilled") {
          setDashboardStats(unwrap<Record<string, unknown>>(statsRes.value) ?? null);
        }
        if (summaryRes.status === "fulfilled") {
          setSummary(unwrap<Record<string, unknown>>(summaryRes.value) ?? null);
        }
        if (appliancesRes.status === "fulfilled") {
          const list = unwrap<unknown>(appliancesRes.value);
          setAppliances(Array.isArray(list) ? (list as Record<string, unknown>[]) : []);
        }
        if (activityStatsRes.status === "fulfilled") {
          setActivityStats(unwrap<Record<string, unknown>>(activityStatsRes.value) ?? null);
        }
        if (activitiesRes.status === "fulfilled") {
          const list = unwrap<unknown>(activitiesRes.value);
          if (Array.isArray(list)) setActivities(list as Record<string, unknown>[]);
        }
        if (recentRes.status === "fulfilled") {
          const body = unwrap<unknown>(recentRes.value) as { activities?: unknown } | unknown[];
          const recent = Array.isArray(body) ? body : (body as { activities?: unknown })?.activities;
          if (Array.isArray(recent) && recent.length > 0) {
            setActivities(recent as Record<string, unknown>[]);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch analytics");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [businessId, isAuthenticated, period]);

  const mergedStats = useMemo(
    () => ({ ...summary, ...dashboardStats, ...activityStats }),
    [summary, dashboardStats, activityStats]
  );

  const dailyScans = useMemo(
    () =>
      pickSeries(mergedStats, [
        "daily_scans",
        "scans_by_day",
        "qr_scans_by_day",
        "scan_history",
        "scans_over_time",
      ]),
    [mergedStats]
  );

  const dailyClaims = useMemo(
    () =>
      pickSeries(mergedStats, [
        "daily_claims",
        "claims_by_day",
        "claim_history",
        "claims_over_time",
      ]),
    [mergedStats]
  );

  const totalScans = pickNumber(mergedStats, [
    "total_scans",
    "qr_scans",
    "scans",
    "scan_count",
  ], dailyScans.reduce((a, b) => a + b, 0));

  const totalClaims = pickNumber(mergedStats, [
    "total_claims",
    "claims",
    "claims_filed",
    "claim_count",
  ], dailyClaims.reduce((a, b) => a + b, 0));

  const scansTrend = pickNumber(mergedStats, ["scans_trend", "scan_trend", "qr_scans_trend"], NaN);

  const openClaims = appliances.reduce((n, a) => n + pickNumber(a, ["pending_claims"], 0), 0);
  const claimsOnProducts = appliances.reduce((n, a) => n + pickNumber(a, ["claims_count"], 0), 0);
  const resolutionRate = claimsOnProducts > 0
    ? Math.round(((claimsOnProducts - openClaims) / claimsOnProducts) * 100)
    : null;
  const withDocs = appliances.filter((a) => pickNumber(a, ["documents_count", "document_count"], 0) > 0).length;
  const coverage = appliances.length > 0 ? Math.round((withDocs / appliances.length) * 100) : null;

  const topAppliances = useMemo(
    () =>
      appliances
        .map((a) => ({
          ...(a as { id?: string; name?: string; category?: string; image_url?: string; color?: string }),
          name: (typeof a.name === "string" && a.name) || "Appliance",
          scans: pickNumber(a, ["scans_count", "scans", "scan_count", "total_scans"], 0),
          claims: pickNumber(a, ["claims_count"], 0),
        }))
        .sort((a, b) => b.scans - a.scans)
        .slice(0, 6),
    [appliances]
  );
  const maxScans = Math.max(1, ...topAppliances.map((a) => a.scans));

  const categories = useMemo(() => {
    const totals = new Map<string, number>();
    for (const a of appliances) {
      const cat = (typeof a.category === "string" && a.category) || "Other";
      totals.set(cat, (totals.get(cat) ?? 0) + pickNumber(a, ["scans_count", "scans"], 0));
    }
    const sum = [...totals.values()].reduce((x, y) => x + y, 0);
    if (sum === 0) return [];
    return [...totals.entries()]
      .map(([name, scans]) => ({ name, scans, share: Math.round((scans / sum) * 100) }))
      .sort((x, y) => y.scans - x.scans);
  }, [appliances]);

  const periodLabel = PERIOD_DAYS[period];

  if (!isAuthenticated) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 text-center">
        <p style={{ color: "var(--color-muted)" }}>Please log in first</p>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>
      <PageHeader
        icon={BarChart3}
        title="Analytics"
        subtitle="How customers use your QR codes, chatbots and warranty flows."
        color="#0891B2"
        actions={
          <div className="flex gap-1 p-1 rounded-xl" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
            {PERIOD_LABELS.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                style={{
                  background: period === p ? "var(--scana-gradient)" : "transparent",
                  color: period === p ? "#FFFFFF" : "var(--color-muted)",
                }}
              >
                Last {PERIOD_DAYS[p]} days
              </button>
            ))}
          </div>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />)}
          </div>
          <div className="h-64 rounded-2xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      ) : error ? (
        <Panel><EmptyState icon={BarChart3} title="Couldn't load analytics" body={error} /></Panel>
      ) : (
        <>
          <StatGrid cols={4}>
            <StatTile icon={ScanLine}    label="QR scans"        value={totalScans.toLocaleString()} color="#6366F1"
              hint={trendHint(scansTrend, "vs previous period")} delay={0.05} />
            <StatTile icon={ShieldCheck} label="Claims filed"    value={totalClaims.toLocaleString()} color="#EF4444"
              hint={`${openClaims} still open`} delay={0.1} />
            <StatTile icon={CheckCircle2} label="Resolution rate" value={resolutionRate === null ? "—" : `${resolutionRate}%`} color="#059669"
              hint="Claims closed out of all filed" delay={0.15} />
            <StatTile icon={BookOpen}    label="Manual coverage" value={coverage === null ? "—" : `${coverage}%`} color="#9333EA"
              hint={`${withDocs} of ${appliances.length} products have docs`} delay={0.2} />
          </StatGrid>

          <div className="grid lg:grid-cols-2 gap-4 mb-4">
            <Panel title="QR scans" subtitle={`Last ${periodLabel} days`} delay={0.2}
              actions={<span className="text-lg font-bold" style={{ color: "#6366F1" }}>{totalScans}</span>}>
              <AreaChart data={dailyScans} color="#6366F1" />
            </Panel>
            <Panel title="Claims filed" subtitle={`Last ${periodLabel} days`} delay={0.25}
              actions={<span className="text-lg font-bold" style={{ color: "#EF4444" }}>{totalClaims}</span>}>
              <AreaChart data={dailyClaims} color="#EF4444" />
            </Panel>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-4">
            {/* Product leaderboard */}
            <Panel className="lg:col-span-2" padded={false} title="Products ranked by scans" subtitle="Which products customers reach for help with most" delay={0.3}>
              {topAppliances.length === 0 ? (
                <EmptyState icon={ScanLine} title="No scans yet" body="Once customers scan your QR codes, products are ranked here." />
              ) : (
                <ol className="pb-2">
                  {topAppliances.map((a, i) => (
                    <li key={a.id ?? i} className="flex items-center gap-3 px-5 py-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                      <span className="w-6 text-xs font-bold text-center" style={{ color: i < 3 ? "#D97706" : "var(--color-muted)" }}>{i + 1}</span>
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                        <ApplianceImage appliance={a} className="w-full h-full" iconSize={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--color-text)" }}>{a.name}</p>
                        <div className="h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ backgroundColor: "var(--color-surface)" }}>
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: "var(--scana-gradient)" }}
                            initial={{ width: 0 }}
                            animate={{ width: `${(a.scans / maxScans) * 100}%` }}
                            transition={{ delay: 0.4 + i * 0.05, duration: 0.6 }}
                          />
                        </div>
                      </div>
                      <div className="text-right shrink-0 w-16">
                        <p className="text-sm font-bold" style={{ color: "var(--color-text)" }}>{a.scans}</p>
                        <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>scans</p>
                      </div>
                      <div className="text-right shrink-0 w-14 hidden sm:block">
                        <p className="text-sm font-bold" style={{ color: a.claims ? "#EF4444" : "var(--color-muted)" }}>{a.claims}</p>
                        <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>claims</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            {/* Category split */}
            <Panel title="Scans by category" subtitle="Share of all scans" delay={0.35}>
              {categories.length === 0 ? (
                <p className="text-xs py-6 text-center" style={{ color: "var(--color-muted)" }}>No data yet</p>
              ) : (
                <>
                  <div className="flex h-3 rounded-full overflow-hidden mb-5">
                    {categories.map((c, i) => (
                      <span key={c.name} style={{ width: `${c.share}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                    ))}
                  </div>
                  <ul className="space-y-3">
                    {categories.map((c, i) => (
                      <li key={c.name} className="flex items-center gap-2.5 text-sm">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                        <span className="flex-1 truncate" style={{ color: "var(--color-sub)" }}>{c.name}</span>
                        <span className="font-semibold" style={{ color: "var(--color-text)" }}>{c.scans}</span>
                        <span className="text-xs w-10 text-right" style={{ color: "var(--color-muted)" }}>{c.share}%</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>
          </div>

          {/* AI outcomes — measured by what customers confirm, not chat volume */}
          <div className="grid lg:grid-cols-3 gap-4 mb-4">
            <Panel className="lg:col-span-2" title="AI support outcomes"
              subtitle={`Last ${periodLabel} days · fixed in chat vs handed to your team`} delay={0.38}
              actions={<Link href="/dashboard/cases" className="text-xs font-semibold" style={{ color: "var(--color-primary)" }}>Open cases →</Link>}>
              {!outcomes || !outcomes.total_journeys ? (
                <EmptyState icon={Sparkles} title="No support journeys yet"
                  body="When customers answer “Did this fix it?” or the AI prepares a case, outcomes are measured here." />
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                    {[
                      { label: "Fixed by AI", value: outcomes.verified_resolution_rate == null ? "—" : `${outcomes.verified_resolution_rate}%`, color: "#059669", icon: Sparkles },
                      { label: "Handed to team", value: outcomes.escalation_rate == null ? "—" : `${outcomes.escalation_rate}%`, color: "#D97706", icon: ClipboardCheck },
                      { label: "Case completeness", value: outcomes.avg_case_completeness == null ? "—" : `${outcomes.avg_case_completeness}%`, color: "#7C3AED", icon: CheckCircle2 },
                      { label: "Safety stops", value: outcomes.safety_stops ?? 0, color: "#DC2626", icon: AlertTriangle },
                    ].map((m) => (
                      <div key={m.label} className="rounded-xl p-3" style={{ backgroundColor: "var(--color-bg)" }}>
                        <m.icon size={14} style={{ color: m.color }} />
                        <p className="text-lg font-bold mt-1" style={{ color: "var(--color-text)" }}>{m.value}</p>
                        <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>{m.label}</p>
                      </div>
                    ))}
                  </div>
                  <OutcomeBars daily={outcomes.daily ?? []} />
                </>
              )}
            </Panel>

            <Panel title="Documentation gaps" subtitle="Questions your manuals couldn't answer" delay={0.4} padded={false}>
              {gaps.length === 0 ? (
                <div className="px-5 pb-5">
                  <p className="text-xs py-4 text-center" style={{ color: "var(--color-muted)" }}>
                    No gaps yet — every question so far matched your manuals.
                  </p>
                </div>
              ) : (
                <ul className="max-h-80 overflow-y-auto">
                  {gaps.slice(0, 12).map((g) => (
                    <li key={g.id} className="group flex gap-3 px-5 py-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                      <HelpCircle size={15} className="shrink-0 mt-0.5" style={{ color: "#D97706" }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm line-clamp-2" style={{ color: "var(--color-text)" }}>{g.question}</p>
                        <p className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>
                          <Link href={`/dashboard/appliances/${g.appliance_id}`} style={{ color: "var(--color-primary)" }}>
                            {g.appliance_name ?? "Product"}
                          </Link>
                          {" · "}asked {g.times_asked}×
                        </p>
                      </div>
                      <button
                        type="button"
                        title="Dismiss"
                        onClick={async () => {
                          setGaps((prev) => prev.filter((x) => x.id !== g.id));
                          try { await api.cases.dismissGap(g.id); } catch { /* keep it hidden locally */ }
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 rounded-md flex items-center justify-center cursor-pointer"
                        style={{ color: "var(--color-muted)" }}
                      >
                        <X size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <ServiceOps days={Math.max(PERIOD_DAYS[period], 30)} />
          <RecurringFaults days={Math.max(PERIOD_DAYS[period], 30)} />

          <Panel title="Recent activity" subtitle="Scans, claims and uploads across all products" delay={0.4}>
            {activities.length === 0 ? (
              <p className="text-xs text-center py-6" style={{ color: "var(--color-muted)" }}>No recent activity</p>
            ) : (
              <ol className="grid md:grid-cols-2 gap-x-8">
                {activities.slice(0, 10).map((activity, i) => {
                  const cfg = ACTIVITY_ICON[String(activity.type)] ?? ACTIVITY_ICON.scan;
                  return (
                    <li key={(activity.id as string) ?? i} className="flex items-center gap-3 py-3" style={{ borderBottom: "1px solid var(--color-border)" }}>
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: cfg.color + "18" }}>
                        <cfg.icon size={14} style={{ color: cfg.color }} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate" style={{ color: "var(--color-text)" }}>{formatActivityLabel(activity)}</p>
                        <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>{formatActivityTime(activity)}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
