"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, ChevronRight, Loader2, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { PricingSideDecor } from "@/components/ui/pricing-side-decor";
import { getPlanById, pricingPlans } from "@/lib/pricing-plans";

interface PricingPlanLayoutProps {
  planId: string;
}

export function PricingPlanLayout({ planId }: PricingPlanLayoutProps) {
  const plan = getPlanById(planId);
  const router = useRouter();
  const [annual, setAnnual] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!plan) {
    return null;
  }

  const price = annual ? plan.annual : plan.monthly;
  const otherPlans = pricingPlans.filter((p) => p.id !== plan.id);

  const handleCTA = async () => {
    if (plan.id === "enterprise") {
      window.location.href = "mailto:sales@scana.in?subject=Enterprise Plan Enquiry";
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: plan.id }),
      });
      const data = (await res.json()) as { url?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
    } catch {
      /* fall through */
    }
    router.push(`/register?plan=${plan.id}`);
    setLoading(false);
  };

  return (
    <div className="relative overflow-x-hidden" style={{ backgroundColor: "var(--color-bg)", fontFamily: "var(--font-sans)" }}>
      <Navbar />
      <PricingSideDecor accent={plan.accent} />

      {/* Hero */}
      <section className="relative py-16 md:py-24 px-6 lg:px-10">
        <div className="max-w-7xl mx-auto">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-medium mb-8 transition-colors hover:opacity-80"
            style={{ color: "var(--color-muted)" }}
          >
            <ArrowLeft size={14} />
            All plans
          </Link>

          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              {plan.badge && (
                <span
                  className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold text-white mb-4"
                  style={{ backgroundColor: plan.accent }}
                >
                  {plan.badge}
                </span>
              )}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xs font-semibold uppercase tracking-widest mb-2"
                style={{ color: plan.accent }}
              >
                {plan.tagline}
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="font-bold tracking-tight mb-4"
                style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)", color: "var(--color-text)", letterSpacing: "-0.03em" }}
              >
                {plan.name} plan
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="text-base leading-relaxed mb-8"
                style={{ color: "var(--color-sub)", maxWidth: "48ch" }}
              >
                {plan.longDescription}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="inline-flex items-center gap-2 p-1 rounded-xl mb-6"
                style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)" }}
              >
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: !annual ? "var(--color-card)" : "transparent",
                    color: !annual ? "var(--color-text)" : "var(--color-muted)",
                  }}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: annual ? "var(--color-card)" : "transparent",
                    color: annual ? "var(--color-text)" : "var(--color-muted)",
                  }}
                >
                  Annual (−20%)
                </button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex items-end gap-2 mb-6"
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={annual ? "a" : "m"}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="font-bold"
                    style={{ fontSize: "3rem", letterSpacing: "-0.04em", color: "var(--color-text)" }}
                  >
                    {price != null ? `$${price}` : "Custom"}
                  </motion.span>
                </AnimatePresence>
                {price != null && (
                  <span className="text-sm mb-2" style={{ color: "var(--color-muted)" }}>/ month</span>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="flex flex-wrap gap-3"
              >
                <button
                  type="button"
                  onClick={handleCTA}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: plan.accent, boxShadow: `0 8px 28px ${plan.accent}40` }}
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : null}
                  {plan.cta}
                  <ChevronRight size={14} />
                </button>
                <Link
                  href="/pricing"
                  className="inline-flex items-center px-5 py-3 rounded-xl text-sm font-medium"
                  style={{ border: "1px solid var(--color-border)", color: "var(--color-sub)" }}
                >
                  Compare all plans
                </Link>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="relative rounded-3xl overflow-hidden aspect-[4/3] shadow-2xl"
              style={{ border: `2px solid ${plan.accent}30` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={plan.heroImage} alt={plan.name} className="w-full h-full object-cover" />
              <div
                className="absolute inset-0"
                style={{ background: `linear-gradient(160deg, transparent 30%, ${plan.accent}99 100%)` }}
              />
              <div className="absolute bottom-6 left-6 right-6">
                <p className="text-white/80 text-xs uppercase tracking-widest mb-1">{plan.name}</p>
                <p className="text-white font-semibold text-lg">{plan.desc}</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Highlights with images */}
      <section className="py-20 px-6 lg:px-10" style={{ backgroundColor: "var(--color-surface)" }}>
        <div className="max-w-7xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] mb-3 text-center" style={{ color: plan.accent }}>
            What&apos;s included
          </p>
          <h2
            className="text-center font-bold tracking-tight mb-14"
            style={{ fontSize: "clamp(1.6rem, 3vw, 2.2rem)", color: "var(--color-text)", letterSpacing: "-0.03em" }}
          >
            Built for {plan.name.toLowerCase()} teams
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {plan.highlights.map((h, i) => (
              <motion.div
                key={h.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.45 }}
                className="rounded-2xl overflow-hidden group"
                style={{
                  backgroundColor: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <div className="h-40 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={h.image}
                    alt={h.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 -mt-10 relative z-10"
                    style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}
                  >
                    <h.icon size={18} style={{ color: h.color }} />
                  </div>
                  <p className="font-semibold text-sm mb-2" style={{ color: "var(--color-text)" }}>{h.title}</p>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--color-sub)" }}>{h.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature list + use cases */}
      <section className="py-20 px-6 lg:px-10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12">
          <div>
            <h2 className="font-bold tracking-tight mb-6" style={{ fontSize: "1.5rem", color: "var(--color-text)" }}>
              Everything in {plan.name}
            </h2>
            <ul className="flex flex-col gap-3">
              {plan.features.map((f, i) => (
                <motion.li
                  key={f}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-start gap-3 text-sm"
                >
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" style={{ color: plan.accent }} />
                  <span style={{ color: "var(--color-sub)" }}>{f}</span>
                </motion.li>
              ))}
            </ul>
          </div>
          <div className="space-y-8">
            <div
              className="rounded-2xl p-6"
              style={{ backgroundColor: plan.accentLight, border: `1px solid ${plan.accent}22` }}
            >
              <p className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: plan.accent }}>
                Ideal for
              </p>
              <ul className="space-y-2">
                {plan.idealFor.map((item) => (
                  <li key={item} className="text-sm flex gap-2" style={{ color: "var(--color-text)" }}>
                    <span style={{ color: plan.accent }}>→</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div
              className="rounded-2xl p-6"
              style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}
            >
              <p className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: "var(--color-muted)" }}>
                Common use cases
              </p>
              <ul className="space-y-2">
                {plan.useCases.map((item) => (
                  <li key={item} className="text-sm" style={{ color: "var(--color-sub)" }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="py-16 px-6 lg:px-10 overflow-hidden" style={{ backgroundColor: "var(--color-surface)" }}>
        <div className="max-w-7xl mx-auto">
          <h2 className="font-bold text-center mb-10" style={{ color: "var(--color-text)" }}>
            See it in action
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {plan.gallery.map((src, i) => (
              <motion.div
                key={src}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="rounded-2xl overflow-hidden aspect-[4/3]"
                style={{ border: "1px solid var(--color-border)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="w-full h-full object-cover" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-20 px-6 lg:px-10">
        <div className="max-w-4xl mx-auto">
          <h2
            className="text-center font-bold tracking-tight mb-12"
            style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", color: "var(--color-text)" }}
          >
            How {plan.name} works
          </h2>
          <div className="flex flex-col gap-5">
            {plan.steps.map((s, i) => (
              <motion.div
                key={s.number}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex gap-5 rounded-2xl p-6"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}
              >
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ backgroundColor: plan.accentLight, color: plan.accent }}
                >
                  {s.number}
                </div>
                <div>
                  <p className="font-semibold mb-1" style={{ color: "var(--color-text)" }}>{s.title}</p>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--color-sub)" }}>{s.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Plan FAQ */}
      <section className="py-20 px-6 lg:px-10" style={{ backgroundColor: "var(--color-surface)" }}>
        <div className="max-w-3xl mx-auto">
          <h2 className="font-bold text-center mb-10" style={{ color: "var(--color-text)" }}>
            {plan.name} FAQ
          </h2>
          <div className="space-y-3">
            {plan.faq.map((item) => (
              <div
                key={item.q}
                className="rounded-xl p-5"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}
              >
                <p className="text-sm font-semibold mb-2" style={{ color: "var(--color-text)" }}>{item.q}</p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--color-sub)" }}>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Other plans */}
      <section className="py-16 px-6 lg:px-10">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-center mb-6" style={{ color: "var(--color-muted)" }}>
            Compare other plans
          </p>
          <div className="grid sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
            {otherPlans.map((p) => (
              <Link
                key={p.id}
                href={`/pricing/${p.id}`}
                className="flex items-center gap-4 rounded-2xl p-5 transition-all hover:shadow-md"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}
              >
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm" style={{ color: "var(--color-text)" }}>{p.name}</p>
                  <p className="text-xs truncate" style={{ color: "var(--color-muted)" }}>{p.tagline}</p>
                </div>
                <ChevronRight size={16} style={{ color: "var(--color-muted)" }} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6" style={{ background: `linear-gradient(135deg, ${plan.accent} 0%, #7C3AED 100%)` }}>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center"
        >
          <h2 className="font-bold text-white text-2xl mb-4">Ready to start with {plan.name}?</h2>
          <p className="text-white/75 text-sm mb-8">No contracts · Cancel any time</p>
          <button
            type="button"
            onClick={handleCTA}
            disabled={loading}
            className="px-8 py-3 rounded-xl text-sm font-semibold bg-white cursor-pointer"
            style={{ color: plan.accent }}
          >
            {plan.cta}
          </button>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}
