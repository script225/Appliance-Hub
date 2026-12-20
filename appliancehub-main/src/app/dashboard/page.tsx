"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus, Upload, QrCode, Package, FileText, ScanLine, CheckCircle2,
  MessageCircle, AlertTriangle, BookOpen, Loader2, ArrowRight, Circle,
  Sparkles, BarChart3, RefreshCw, type LucideIcon, ClipboardCheck,
} from "lucide-react";
import { useAuth, useDashboard } from "@/lib/hooks";
import { api } from "@/lib/api-client";
import { ApplianceImage } from "@/components/dashboard/appliance-image";

const EASE = [0.2, 0, 0, 1] as const;

const card = {
  backgroundColor: "var(--color-card)",
  border: "1px solid var(--color-border)",
  boxShadow: "var(--shadow-sm)",
} as const;

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
  active:   { label: "Live",     color: "#047857", bg: "#D1FAE5" },
  training: { label: "Training", color: "#B45309", bg: "#FEF3C7" },
  draft:    { label: "Draft",    color: "#475569", bg: "#F1F5F9" },
};

const activityConfig: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  claim:   { icon: FileText,     color: "#EF4444", bg: "#FEF2F2" },
  scan:    { icon: ScanLine,     color: "#0891B2", bg: "#ECFEFF" },
  resolve: { icon: CheckCircle2, color: "#059669", bg: "#ECFDF5" },
  upload:  { icon: Upload,       color: "#7C3AED", bg: "#F5F3FF" },
};

function timeAgo(value?: string) {
  if (!value) return "";
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (Number.isNaN(diff)) return "";
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} d ago`;
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

// ── KPI tile ──────────────────────────────────────────────────────────
function Kpi({
  icon: Icon, label, value, sub, color, delay,
}: {
  icon: LucideIcon; label: string; value: number; sub: string; color: string; delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: EASE }}
      className="rounded-2xl p-5 flex items-center gap-4"
      style={card}
    >
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: color + "18" }}
      >
        <Icon size={19} style={{ color }} strokeWidth={1.8} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium" style={{ color: "var(--color-muted)" }}>{label}</p>
        <p className="font-bold leading-tight" style={{ fontSize: "1.6rem", color: "var(--color-text)", letterSpacing: "-0.04em" }}>
          {value.toLocaleString()}
        </p>
        <p className="text-[11px] truncate" style={{ color: "var(--color-muted)" }}>{sub}</p>
      </div>
    </motion.div>
  );
}

// ── Appliance card ────────────────────────────────────────────────────
function ApplianceCard({ a, delay }: { a: any; delay: number }) {
  const status = STATUS_STYLE[a.status] ?? STATUS_STYLE.draft;
  const docs = a.documents_count ?? a.documents?.length ?? 0;
  const pending = a.pending_claims ?? 0;
  const stats = [
    { label: "Scans",  value: a.scans_count ?? 0 },
    { label: "Claims", value: a.claims_count ?? 0 },
    { label: "Docs",   value: docs },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: EASE }}
      whileHover={{ y: -3 }}
      className="rounded-2xl overflow-hidden flex flex-col group"
      style={card}
    >
      <Link href={`/dashboard/appliances/${a.id}`} className="block relative aspect-[16/10] overflow-hidden">
        <ApplianceImage
          appliance={a}
          className="w-full h-full transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        <span
          className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full"
          style={{ color: status.color, backgroundColor: status.bg }}
        >
          {status.label}
        </span>
        {pending > 0 && (
          <span
            className="absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1"
            style={{ color: "#B91C1C", backgroundColor: "#FEE2E2" }}
          >
            <AlertTriangle size={11} /> {pending} open
          </span>
        )}
        <span className="absolute bottom-3 left-3 text-[11px] font-medium text-white/90">
          {a.category}
        </span>
      </Link>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="min-w-0">
          <Link href={`/dashboard/appliances/${a.id}`}>
            <h4 className="font-semibold text-sm truncate" style={{ color: "var(--color-text)" }}>{a.name}</h4>
          </Link>
          <p className="text-xs mt-0.5 truncate" style={{ color: "var(--color-muted)" }}>
            {a.model || a.sku || "Model not set"}
          </p>
        </div>

        <div className="grid grid-cols-3 rounded-xl py-2" style={{ backgroundColor: "var(--color-bg)" }}>
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="text-center"
              style={{ borderLeft: i ? "1px solid var(--color-border)" : "none" }}
            >
              <p className="text-sm font-bold" style={{ color: "var(--color-text)" }}>{s.value}</p>
              <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{s.label}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mt-auto">
          <Link
            href={`/dashboard/appliances/${a.id}`}
            className="flex-1 text-center text-xs font-semibold py-2 rounded-lg transition-colors"
            style={{ backgroundColor: "var(--color-primary-light)", color: "var(--color-primary)" }}
          >
            Manage
          </Link>
          <Link
            href={`/chat/${a.id}`}
            className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-lg"
            style={{ border: "1px solid var(--color-border)", color: "var(--color-sub)" }}
          >
            <MessageCircle size={12} /> Test bot
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

// ── Main component ────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const { stats, appliances, recentActivity, loading, error, refetch } = useDashboard(user?.business_id || "");

  // AI support outcomes and cases waiting for a person
  const [outcomes, setOutcomes] = useState<any>(null);
  const [waitingCases, setWaitingCases] = useState<any[]>([]);
  useEffect(() => {
    const bid = user?.business_id;
    if (!bid) return;
    const body = (r: any) => r?.data ?? r;
    api.cases.metrics(bid, 30).then((r) => setOutcomes(body(r))).catch(() => setOutcomes(null));
    Promise.all([api.cases.list(bid, { outcome: "escalated" }), api.cases.list(bid, { outcome: "open" })])
      .then(([a, b]) => setWaitingCases([...(body(a) ?? []), ...(body(b) ?? [])]))
      .catch(() => setWaitingCases([]));
  }, [user?.business_id]);

  if (loading && appliances.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]" style={{ backgroundColor: "var(--color-bg)" }}>
        <Loader2 size={26} className="animate-spin" style={{ color: "var(--color-primary)" }} />
      </div>
    );
  }

  const list: any[] = appliances ?? [];
  const sum = (key: string) => list.reduce((n, a) => n + (Number(a[key]) || 0), 0);
  const totalScans   = sum("scans_count");
  const totalClaims  = sum("claims_count") || stats?.total_claims || 0;
  const openClaims   = sum("pending_claims") || stats?.pending_claims || 0;
  const totalDocs    = list.reduce((n, a) => n + (a.documents_count ?? a.documents?.length ?? 0), 0);
  const liveCount    = list.filter((a) => a.status === "active").length;
  const trainingCount = list.filter((a) => a.status === "training").length;

  // Things that need the owner's attention, most urgent first
  const attention = list.flatMap((a) => {
    const items: { id: string; tone: "red" | "amber" | "slate"; title: string; detail: string; href: string; cta: string }[] = [];
    if ((a.pending_claims ?? 0) > 0)
      items.push({ id: a.id + "c", tone: "red", title: a.name, detail: `${a.pending_claims} open claim${a.pending_claims > 1 ? "s" : ""} waiting`, href: `/dashboard/appliances/${a.id}`, cta: "Review" });
    if ((a.documents_count ?? a.documents?.length ?? 0) === 0)
      items.push({ id: a.id + "d", tone: "amber", title: a.name, detail: "No manual uploaded — the chatbot can't answer yet", href: `/dashboard/appliances/${a.id}`, cta: "Upload" });
    if (a.status === "draft")
      items.push({ id: a.id + "s", tone: "slate", title: a.name, detail: "Still a draft — customers can't scan it", href: `/dashboard/appliances/${a.id}`, cta: "Publish" });
    return items;
  });
  // Cases the AI handed over come first — a customer is waiting on them
  attention.unshift(
    ...waitingCases.slice(0, 3).map((c) => ({
      id: `case-${c.id}`,
      tone: "red" as const,
      title: c.safety_flag ? `Safety: ${c.appliance_name ?? "product"}` : (c.customer_name || c.appliance_name || "Support case"),
      detail: (c.summary || c.symptoms || "Customer needs help").slice(0, 80),
      href: "/dashboard/cases",
      cta: "Open case",
    })),
  );
  const toneColor = { red: "#EF4444", amber: "#F59E0B", slate: "#64748B" };

  const setup = [
    { label: "Add your first product",   done: list.length > 0, href: "/dashboard/appliances" },
    { label: "Upload a manual or guide", done: totalDocs > 0,   href: "/dashboard/appliances" },
    { label: "Take a product live",      done: liveCount > 0,   href: "/dashboard/appliances" },
    { label: "Get your first QR scan",   done: totalScans > 0,  href: "/dashboard/appliances" },
  ];
  const setupDone = setup.filter((s) => s.done).length;

  const activities: any[] = recentActivity?.activities ?? (Array.isArray(recentActivity) ? recentActivity : []);
  const nameById = Object.fromEntries(list.map((a) => [a.id, a.name]));
  const firstName = (user?.name || "").split(" ")[0];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6" style={{ backgroundColor: "var(--color-bg)", minHeight: "100%" }}>

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white"
        style={{ background: "var(--scana-gradient)", boxShadow: "var(--shadow-indigo)" }}
      >
        <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/10" />
        <div className="absolute right-24 -bottom-24 w-56 h-56 rounded-full bg-white/10" />

        <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-white/75">
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </p>
            <h1 className="font-bold tracking-tight text-2xl sm:text-3xl mt-1">
              {greeting()}{firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="text-sm text-white/85 mt-2 max-w-xl">
              {list.length === 0
                ? "Add your first product to generate a QR code and an AI support assistant for it."
                : attention.length > 0
                  ? `${attention.length} thing${attention.length > 1 ? "s" : ""} need${attention.length > 1 ? "" : "s"} your attention across ${list.length} product${list.length > 1 ? "s" : ""}.`
                  : `All ${list.length} product${list.length > 1 ? "s are" : " is"} in good shape. Nothing needs your attention.`}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/appliances"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white"
              style={{ color: "var(--color-primary-dark)" }}
            >
              <Plus size={16} /> Add appliance
            </Link>
            <Link
              href="/dashboard/appliances"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/15 hover:bg-white/25 transition-colors"
            >
              <QrCode size={16} /> QR codes
            </Link>
            <Link
              href="/dashboard/analytics"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/15 hover:bg-white/25 transition-colors"
            >
              <BarChart3 size={16} /> Analytics
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Error state */}
      {error && (
        <div className="rounded-2xl p-4 flex items-center justify-between gap-4" style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA" }}>
          <p className="text-sm font-medium" style={{ color: "#B91C1C" }}>
            Couldn&apos;t load everything: {error.message}
          </p>
          <button
            type="button"
            onClick={refetch}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
            style={{ backgroundColor: "#FFFFFF", color: "#B91C1C", border: "1px solid #FECACA" }}
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi icon={Package}   label="Products"       value={list.length} sub={`${liveCount} live · ${trainingCount} training`} color="#6366F1" delay={0.05} />
        <Kpi icon={ScanLine}  label="QR scans"       value={totalScans}  sub="Customers who opened support"                 color="#0891B2" delay={0.1} />
        <Kpi icon={FileText}  label="Open claims"    value={openClaims}  sub={`${totalClaims} claims in total`}             color="#EF4444" delay={0.15} />
        <Kpi icon={BookOpen}  label="Knowledge docs" value={totalDocs}   sub="Manuals & guides the AI has read"             color="#7C3AED" delay={0.2} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Products */}
        <section className="xl:col-span-2 space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-bold text-lg" style={{ color: "var(--color-text)" }}>Your products</h2>
              <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                Each product has its own QR code and AI assistant
              </p>
            </div>
            {list.length > 0 && (
              <Link href="/dashboard/appliances" className="flex items-center gap-1 text-sm font-semibold" style={{ color: "var(--color-primary)" }}>
                View all <ArrowRight size={14} />
              </Link>
            )}
          </div>

          {list.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
              {list.slice(0, 6).map((a, i) => (
                <ApplianceCard key={a.id} a={a} delay={0.25 + i * 0.05} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl p-10 flex flex-col items-center text-center" style={{ ...card, borderStyle: "dashed" }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-primary-light)" }}>
                <Package size={24} style={{ color: "var(--color-primary)" }} />
              </div>
              <h3 className="font-semibold" style={{ color: "var(--color-text)" }}>No products yet</h3>
              <p className="text-sm mt-1 max-w-sm" style={{ color: "var(--color-muted)" }}>
                Add a product, upload its manual, and print the QR code. Your customers get an AI assistant that knows it inside out.
              </p>
              <Link
                href="/dashboard/appliances"
                className="mt-5 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: "var(--scana-gradient)" }}
              >
                <Plus size={16} /> Add your first product
              </Link>
            </div>
          )}
        </section>

        {/* Side column */}
        <aside className="space-y-6">

          {/* Setup checklist — hidden once everything is done */}
          {setupDone < setup.length && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4, ease: EASE }}
              className="rounded-2xl p-5"
              style={card}
            >
              <div className="flex items-center gap-2 mb-1">
                <Sparkles size={15} style={{ color: "var(--color-primary)" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text)" }}>Get set up</h3>
                <span className="ml-auto text-xs font-semibold" style={{ color: "var(--color-muted)" }}>
                  {setupDone}/{setup.length}
                </span>
              </div>
              <div className="h-1.5 rounded-full my-3 overflow-hidden" style={{ backgroundColor: "var(--color-surface)" }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: "var(--scana-gradient)" }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(setupDone / setup.length) * 100}%` }}
                  transition={{ delay: 0.5, duration: 0.6, ease: EASE }}
                />
              </div>
              <ul className="space-y-1">
                {setup.map((s) => (
                  <li key={s.label}>
                    <Link href={s.href} className="flex items-center gap-2.5 py-1.5 text-sm">
                      {s.done
                        ? <CheckCircle2 size={16} style={{ color: "var(--color-success)" }} />
                        : <Circle size={16} style={{ color: "var(--color-border-strong)" }} />}
                      <span style={{ color: s.done ? "var(--color-muted)" : "var(--color-text)", textDecoration: s.done ? "line-through" : "none" }}>
                        {s.label}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

          {/* AI outcomes this month */}
          {outcomes?.total_journeys > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.4, ease: EASE }}
              className="rounded-2xl p-5"
              style={{ background: "linear-gradient(135deg, #ECFDF5, #EEF2FF)", border: "1px solid #D1FAE5" }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={15} style={{ color: "#059669" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text)" }}>AI support · last 30 days</h3>
              </div>
              <div className="flex items-end gap-6">
                <div>
                  <p className="text-3xl font-bold" style={{ color: "#047857", letterSpacing: "-0.03em" }}>
                    {outcomes.verified_resolution_rate ?? 0}%
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--color-sub)" }}>fixed in chat, confirmed by customers</p>
                </div>
                <div className="text-right ml-auto">
                  <p className="text-lg font-bold" style={{ color: "var(--color-text)" }}>{outcomes.total_journeys}</p>
                  <p className="text-[11px]" style={{ color: "var(--color-sub)" }}>journeys</p>
                </div>
              </div>
              <Link href="/dashboard/cases" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--color-primary)" }}>
                <ClipboardCheck size={13} /> {waitingCases.length} case{waitingCases.length === 1 ? "" : "s"} waiting for your team
              </Link>
            </motion.div>
          )}

          {/* Needs attention */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4, ease: EASE }}
            className="rounded-2xl p-5"
            style={card}
          >
            <h3 className="font-bold text-sm mb-3" style={{ color: "var(--color-text)" }}>Needs attention</h3>
            {attention.length === 0 ? (
              <div className="flex items-center gap-3 py-2">
                <CheckCircle2 size={18} style={{ color: "var(--color-success)" }} />
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>You&apos;re all caught up.</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {attention.slice(0, 5).map((t) => (
                  <li key={t.id}>
                    <Link
                      href={t.href}
                      className="flex items-center gap-3 p-2.5 rounded-xl transition-colors hover:bg-[var(--color-bg)]"
                    >
                      <span className="w-1.5 self-stretch rounded-full shrink-0" style={{ backgroundColor: toneColor[t.tone] }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{t.title}</p>
                        <p className="text-xs" style={{ color: "var(--color-muted)" }}>{t.detail}</p>
                      </div>
                      <span className="text-xs font-semibold shrink-0" style={{ color: "var(--color-primary)" }}>{t.cta}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>

          {/* Recent activity */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.4, ease: EASE }}
            className="rounded-2xl p-5"
            style={card}
          >
            <h3 className="font-bold text-sm mb-3" style={{ color: "var(--color-text)" }}>Recent activity</h3>
            {activities.length === 0 ? (
              <p className="text-sm py-2" style={{ color: "var(--color-muted)" }}>
                Scans, claims and uploads will show up here.
              </p>
            ) : (
              <ol className="relative">
                {activities.slice(0, 6).map((act, i) => {
                  const cfg = activityConfig[act.type] ?? activityConfig.scan;
                  const Icon = cfg.icon;
                  const sub = nameById[act.appliance_id] ?? act.metadata?.appliance_name;
                  return (
                    <li key={act.id ?? i} className="flex gap-3 pb-4 last:pb-0 relative">
                      {i < Math.min(activities.length, 6) - 1 && (
                        <span className="absolute left-4 top-9 bottom-0 w-px" style={{ backgroundColor: "var(--color-border)" }} />
                      )}
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: cfg.bg }}>
                        <Icon size={14} style={{ color: cfg.color }} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm" style={{ color: "var(--color-text)" }}>{act.text}</p>
                        <p className="text-xs truncate" style={{ color: "var(--color-muted)" }}>
                          {[sub, timeAgo(act.created_at)].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </motion.div>

        </aside>
      </div>
    </div>
  );
}
