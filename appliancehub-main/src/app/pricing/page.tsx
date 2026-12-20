"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, ChevronDown, Loader2 } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import {
  pricingPlans as plans,
  compareCategories,
  pricingFAQ,
  trustLogos,
  whyScana,
} from "@/lib/pricing-plans";

/* ── ORYZO constants ── */
const C  = "#F7F5FF";   // canvas
const CR = "#1E1B4B";   // cream
const MU = "#5B5B7E";   // muted
const DV = "#DDD6FE";   // divider
const CK = "#EDE9FE";   // cork
const AC = "#DB2777";   // accent
const FN = "'Plus Jakarta Sans', sans-serif";

/* ── Comparison cell ── */
function Cell({ val }: { val: boolean | string }) {
  if (val === true)  return <Check size={14} style={{ color: AC, margin: "0 auto" }} />;
  if (val === false) return <X     size={12} style={{ color: DV, margin: "0 auto" }} />;
  return <span style={{ fontSize: "11px", color: CR, fontFamily: FN }}>{val}</span>;
}

/* ── FAQ row ── */
function FAQRow({ q, a, open, onToggle }: { q: string; a: string; open: boolean; onToggle: () => void }) {
  return (
    <div style={{ borderBottom: `1px dashed ${DV}` }}>
      <button
        onClick={onToggle}
        className="w-full text-left flex items-start justify-between gap-6"
        style={{ padding: "20px 0", background: "none", border: "none", cursor: "pointer", fontFamily: FN }}
      >
        <span style={{ fontSize: "14px", fontWeight: 500, color: CR, lineHeight: 1.4 }}>{q}</span>
        <ChevronDown
          size={14}
          style={{ color: MU, flexShrink: 0, marginTop: "3px",
            transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
          >
            <p style={{ fontSize: "13px", color: MU, lineHeight: 1.65, paddingBottom: "20px", fontFamily: FN }}>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Main content ── */
function PricingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [annual,  setAnnual]  = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  useEffect(() => {
    const p = searchParams.get("plan");
    if (p && ["starter", "growth", "enterprise"].includes(p)) {
      router.replace(`/pricing/${p}`);
    }
  }, [searchParams, router]);

  const handleCTA = async (planId: string) => {
    if (planId === "enterprise") {
      window.location.href = "mailto:sales@scana.in?subject=Enterprise Plan Enquiry";
      return;
    }
    setLoading(planId);
    try {
      const res  = await fetch("/api/stripe/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = await res.json() as { url?: string };
      if (data.url) { window.location.href = data.url; return; }
    } catch { /* fall through */ }
    router.push(`/register?plan=${planId}`);
    setLoading(null);
  };

  return (
    <div style={{ backgroundColor: C, fontFamily: FN, minHeight: "100vh" }}>
      <Navbar />

      {/* ── Hero ── */}
      <section className="px-6 md:px-10 pt-36 pb-16" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "20px" }}
        >
          PRICING
        </motion.p>

        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.5, ease: "easeOut" }}
            style={{ fontSize: "clamp(32px, 5vw, 51px)", fontWeight: 500, lineHeight: 0.92,
              color: CR, maxWidth: "14ch", margin: 0, letterSpacing: "normal" }}
          >
            Plans that grow with your brand.
          </motion.h1>

          <div className="flex flex-col gap-5">
            <motion.p
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
              style={{ fontSize: "14px", color: MU, lineHeight: 1.6, maxWidth: "38ch" }}
            >
              Start free, upgrade when you&apos;re ready. No hidden fees, no contracts.
            </motion.p>

            {/* Billing toggle */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
              className="flex items-center"
              style={{ gap: "0", border: `1px solid ${DV}`, borderRadius: "36px", width: "fit-content", overflow: "hidden" }}
            >
              {(["Monthly", "Annual"] as const).map((label) => {
                const isAnnual = label === "Annual";
                const active   = isAnnual === annual;
                return (
                  <button
                    key={label}
                    onClick={() => setAnnual(isAnnual)}
                    style={{
                      padding: "9px 20px",
                      background: active ? CK : "transparent",
                      border: "none",
                      color: active ? CR : MU,
                      fontSize: "12px",
                      fontFamily: FN,
                      letterSpacing: "0.06em",
                      cursor: "pointer",
                      transition: "background 0.2s ease, color 0.2s ease",
                    }}
                  >
                    {label}{isAnnual && " (−20%)"}
                  </button>
                );
              })}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Plan cards ── */}
      <section className="px-6 md:px-10 py-20" style={{ borderBottom: `1px dashed ${DV}` }}>
        <div className="grid md:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {plans.map((plan, i) => {
            const price       = annual ? plan.annual : plan.monthly;
            const isHighlight = plan.highlight;
            const isLoading   = loading === plan.id;

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.45, ease: "easeOut" }}
                style={{
                  background:   isHighlight ? CK        : "rgba(237,233,254,0.25)",
                  border:       isHighlight ? `1px solid ${CR}` : `1px solid ${DV}`,
                  borderRadius: "2px",
                  overflow:     "hidden",
                  display:      "flex",
                  flexDirection: "column",
                  transform:    isHighlight ? "translateY(-8px)" : "none",
                }}
              >
                {/* Plan image */}
                <div style={{ position: "relative", height: "160px", overflow: "hidden" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={plan.image} alt={plan.name}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  <div style={{ position: "absolute", inset: 0,
                    background: `linear-gradient(to bottom, rgba(247,245,255,0.3) 0%, rgba(247,245,255,0.9) 100%)` }} />
                  <div style={{ position: "absolute", bottom: "16px", left: "16px", right: "16px" }}>
                    <div className="flex items-center justify-between gap-2">
                      <p style={{ fontSize: "11px", color: CR, letterSpacing: "0.10em", opacity: 0.7, margin: 0 }}>
                        {plan.name.toUpperCase()}
                      </p>
                      {plan.badge && (
                        <span style={{ fontSize: "9px", color: AC, border: `1px solid ${AC}`,
                          borderRadius: "36px", padding: "2px 8px", letterSpacing: "0.08em" }}>
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: "12px", color: CR, margin: "4px 0 0", opacity: 0.6 }}>{plan.tagline}</p>
                  </div>
                </div>

                {/* Body */}
                <div style={{ padding: "20px", flex: 1, display: "flex", flexDirection: "column", gap: "16px" }}>
                  {/* Price */}
                  <div style={{ borderBottom: `1px dashed ${DV}`, paddingBottom: "16px" }}>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={annual ? "a" : "m"}
                        initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.15 }}
                        style={{ fontSize: "36px", fontWeight: 500, color: CR, lineHeight: 1, margin: 0 }}
                      >
                        {price != null ? `$${price}` : "Custom"}
                        {price != null && <span style={{ fontSize: "13px", color: MU, fontWeight: 400 }}> / mo</span>}
                      </motion.p>
                    </AnimatePresence>
                    {annual && price != null && (
                      <p style={{ fontSize: "10px", color: MU, marginTop: "4px", letterSpacing: "0.06em" }}>
                        BILLED ${price * 12}/YR
                      </p>
                    )}
                  </div>

                  {/* Features */}
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
                    {plan.features.map((f) => (
                      <li key={f} style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                        <span style={{ color: AC, fontSize: "12px", lineHeight: "20px", flexShrink: 0 }}>—</span>
                        <span style={{ fontSize: "13px", color: MU, lineHeight: 1.5 }}>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Actions */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "4px" }}>
                    <button
                      onClick={() => handleCTA(plan.id)}
                      disabled={isLoading}
                      style={{
                        background:   isHighlight ? CR : "transparent",
                        border:       isHighlight ? "none" : `1px solid ${DV}`,
                        borderRadius: "36px",
                        color:        isHighlight ? C   : CR,
                        fontSize:     "13px",
                        fontFamily:   FN,
                        letterSpacing: "0.04em",
                        padding:      "12px 20px",
                        cursor:       isLoading ? "not-allowed" : "pointer",
                        opacity:      isLoading ? 0.6 : 1,
                        transition:   "opacity 0.2s",
                        display:      "flex",
                        alignItems:   "center",
                        justifyContent: "center",
                        gap:          "8px",
                      }}
                    >
                      {isLoading ? <><Loader2 size={13} className="animate-spin" /> Redirecting…</> : plan.cta}
                    </button>

                    <Link
                      href={`/pricing/${plan.id}`}
                      style={{ fontSize: "11px", color: MU, letterSpacing: "0.06em",
                        textAlign: "center", textDecoration: "none",
                        borderBottom: `1px solid transparent`,
                        transition: "color 0.2s, border-color 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLAnchorElement).style.color = CR;
                        (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV;
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLAnchorElement).style.color = MU;
                        (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = "transparent";
                      }}
                    >
                      VIEW FULL DETAILS →
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <p style={{ fontSize: "10px", color: MU, letterSpacing: "0.08em", textAlign: "center", marginTop: "32px" }}>
          — NO CONTRACTS &nbsp;&nbsp; — CANCEL ANY TIME &nbsp;&nbsp; — CANCEL ANY TIME
        </p>
      </section>

      {/* ── Trust logos ── */}
      <section className="px-6 md:px-10 py-12" style={{ borderBottom: `1px dashed ${DV}` }}>
        <p style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", textAlign: "center", marginBottom: "28px" }}>
          TRUSTED BY 120+ BRANDS WORLDWIDE
        </p>
        <div className="flex flex-wrap items-center justify-center gap-10 md:gap-16">
          {trustLogos.map((logo) => (
            <span key={logo} style={{ fontSize: "14px", fontWeight: 600, color: CR, opacity: 0.18, letterSpacing: "0.04em" }}>
              {logo}
            </span>
          ))}
        </div>
      </section>

      {/* ── Comparison table ── */}
      <section className="px-6 md:px-10 py-24" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "16px" }}
        >
          COMPARE PLANS
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          style={{ fontSize: "clamp(24px, 4vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: CR, margin: "0 0 40px" }}
        >
          Everything, side by side.
        </motion.h2>

        <div className="overflow-x-auto">
          <div style={{ minWidth: "640px" }}>
            {/* Header row */}
            <div className="grid grid-cols-4" style={{ borderBottom: `1px dashed ${DV}`, paddingBottom: "12px", marginBottom: "0" }}>
              <div />
              {plans.map((p) => (
                <div
                  key={p.id}
                  onClick={() => router.push(`/pricing/${p.id}`)}
                  style={{ textAlign: "center", cursor: "pointer", padding: "0 8px" }}
                >
                  <p style={{ fontSize: "10px", color: AC, letterSpacing: "0.10em", marginBottom: "4px" }}>{p.name.toUpperCase()}</p>
                  <p style={{ fontSize: "22px", fontWeight: 500, color: CR, margin: 0 }}>
                    {p.monthly != null ? `$${annual ? p.annual : p.monthly}` : "Custom"}
                  </p>
                  {p.monthly != null && <p style={{ fontSize: "9px", color: MU, letterSpacing: "0.06em" }}>/MO</p>}
                </div>
              ))}
            </div>

            {/* Category rows */}
            {compareCategories.map((cat) => (
              <div key={cat.label}>
                <div style={{ padding: "14px 0 8px", borderBottom: `1px solid rgba(196,181,253,0.5)` }}>
                  <p style={{ fontSize: "9px", color: MU, letterSpacing: "0.14em" }}>{cat.label.toUpperCase()}</p>
                </div>
                {cat.rows.map((row, ri) => (
                  <div
                    key={row.feature}
                    className="grid grid-cols-4"
                    style={{
                      borderBottom: ri < cat.rows.length - 1 ? `1px dashed ${DV}` : "none",
                      padding: "10px 0",
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.background = "rgba(237,233,254,0.2)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.background = "transparent")}
                  >
                    <p style={{ fontSize: "12px", color: MU, margin: 0, paddingRight: "16px" }}>{row.feature}</p>
                    {(["starter", "growth", "enterprise"] as const).map((key) => (
                      <div key={key} style={{ textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Cell val={row[key]} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why Scana ── */}
      <section className="px-6 md:px-10 py-20" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "16px" }}
        >
          WHY SCANA
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          style={{ fontSize: "clamp(24px, 4vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: CR, margin: "0 0 48px" }}
        >
          Why brands choose us.
        </motion.h2>

        <div className="grid md:grid-cols-3 gap-0">
          {whyScana.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
              style={{
                padding:     "32px",
                borderRight: i < 2 ? `1px dashed ${DV}` : "none",
                borderBottom: i < 3 ? `1px dashed ${DV}` : "none",
              }}
            >
              <item.icon size={16} style={{ color: AC, marginBottom: "16px", display: "block" }} />
              <p style={{ fontSize: "14px", fontWeight: 500, color: CR, margin: "0 0 8px" }}>{item.title}</p>
              <p style={{ fontSize: "13px", color: MU, lineHeight: 1.6, margin: 0 }}>{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="px-6 md:px-10 py-24" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "16px" }}
        >
          PRICING FAQ
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          style={{ fontSize: "clamp(24px, 4vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: CR, margin: "0 0 40px", maxWidth: "18ch" }}
        >
          Pricing questions, answered.
        </motion.h2>

        <div style={{ maxWidth: "720px", borderTop: `1px dashed ${DV}` }}>
          {pricingFAQ.map((item, i) => (
            <FAQRow
              key={i} q={item.q} a={item.a}
              open={openFAQ === i}
              onToggle={() => setOpenFAQ(openFAQ === i ? null : i)}
            />
          ))}
        </div>

        <p style={{ fontSize: "13px", color: MU, marginTop: "32px" }}>
          Still have questions?{" "}
          <a
            href="mailto:sales@scana.in"
            style={{ color: CR, borderBottom: `1px solid ${DV}`, transition: "border-color 0.2s" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CR)}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV)}
          >
            Email our sales team
          </a>
        </p>
      </section>

      {/* ── Final CTA ── */}
      <section className="px-6 md:px-10 py-28" style={{ background: "var(--sec-band)" }}>
        <motion.div
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="max-w-2xl"
        >
          <p style={{ fontSize: "10px", color: AC, letterSpacing: "0.12em", marginBottom: "20px" }}>GET STARTED</p>
          <h2 style={{ fontSize: "clamp(28px, 4.5vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: CR, margin: "0 0 20px" }}>
            Get started today.
          </h2>
          <p style={{ fontSize: "14px", color: MU, lineHeight: 1.6, maxWidth: "40ch", margin: "0 0 36px" }}>
            Join 120+ brands already delivering 5‑star post-purchase support with Scana.
            No contracts. No hidden fees. Live in under a day.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleCTA("growth")}
              style={{
                background: CR, border: "none", borderRadius: "36px",
                color: C, fontSize: "14px", fontFamily: FN,
                letterSpacing: "0.04em", padding: "14px 28px", cursor: "pointer",
                transition: "opacity 0.2s",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.8")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
            >
              GET STARTED — GROWTH
            </button>
            <button
              onClick={() => router.push("/register")}
              style={{
                background: "transparent", border: `1px solid ${DV}`, borderRadius: "22.5px",
                color: CR, fontSize: "12px", fontFamily: FN,
                letterSpacing: "0.06em", padding: "7.5px 18px", cursor: "pointer",
                transition: "border-color 0.2s, color 0.2s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = CR;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = DV;
              }}
            >
              START WITH STARTER →
            </button>
          </div>
          <p style={{ fontSize: "10px", color: MU, marginTop: "20px", letterSpacing: "0.06em" }}>
            — NO CONTRACTS &nbsp;&nbsp; — CANCEL ANY TIME &nbsp;&nbsp; — CANCEL ANY TIME
          </p>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: "100vh", backgroundColor: C, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Loader2 size={22} className="animate-spin" style={{ color: MU }} />
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
