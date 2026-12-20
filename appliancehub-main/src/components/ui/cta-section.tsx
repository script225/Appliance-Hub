"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { pricingPlans } from "@/lib/pricing-plans";

export function CTASection() {
  const router  = useRouter();
  const [loading, setLoading] = useState<number | null>(null);

  const handleCTA = async (e: React.MouseEvent, idx: number, planId: string) => {
    e.stopPropagation();
    e.preventDefault();

    if (planId === "enterprise") {
      window.location.href = "mailto:sales@scana.in?subject=Enterprise Plan Enquiry";
      return;
    }

    setLoading(idx);
    try {
      const res  = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = (await res.json()) as { url?: string };
      if (data.url) { window.location.href = data.url; return; }
    } catch { /* fall through */ }
    router.push(`/register?plan=${planId}`);
    setLoading(null);
  };

  return (
    <section
      id="pricing"
      style={{
        background: "var(--sec-cta)",
        fontFamily: "var(--font-sans)",
        paddingTop: "100px",
        paddingBottom: "100px",
      }}
    >
      <div className="w-full px-6 md:px-10">

        {/* Header */}
        <div className="pb-12" style={{ borderBottom: "1px dashed #DDD6FE" }}>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "20px" }}
          >
            PRICING
          </motion.p>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.05, duration: 0.5, ease: "easeOut" }}
              style={{
                fontSize: "clamp(28px, 4.5vw, 41px)",
                fontWeight: 500,
                lineHeight: 1.00,
                color: "#1E1B4B",
                letterSpacing: "normal",
                maxWidth: "16ch",
                margin: 0,
              }}
            >
              Simple, transparent pricing.
            </motion.h2>
            <p style={{ fontSize: "14px", color: "#5B5B7E", maxWidth: "36ch", margin: 0 }}>
              No contracts on every plan. Setup in under a day.
            </p>
          </div>
        </div>

        {/* Plan rows */}
        <div>
          {pricingPlans.map((plan, idx) => {
            const isLoading = loading === idx;
            const price     = plan.monthly;

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: idx * 0.06, duration: 0.4, ease: "easeOut" }}
                className="flex flex-col md:flex-row md:items-center gap-6 md:gap-10 py-8"
                style={{ borderBottom: "1px dashed #DDD6FE" }}
              >
                {/* Index */}
                <span style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", minWidth: "28px" }}>
                  0{idx + 1}
                </span>

                {/* Plan name */}
                <div className="md:w-48 shrink-0">
                  <p style={{ fontSize: "18px", fontWeight: 400, color: "#1E1B4B", margin: 0 }}>
                    {plan.name}
                  </p>
                  {plan.badge && (
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: "4px",
                        fontSize: "10px",
                        color: "#DB2777",
                        letterSpacing: "0.08em",
                        border: "1px solid #DB2777",
                        borderRadius: "36px",
                        padding: "2px 8px",
                      }}
                    >
                      {plan.badge.toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Tagline */}
                <p
                  className="flex-1"
                  style={{ fontSize: "14px", color: "#5B5B7E", margin: 0, maxWidth: "42ch" }}
                >
                  {plan.desc}
                </p>

                {/* Features list — top 3 only */}
                <ul
                  className="hidden lg:flex flex-col gap-1.5"
                  style={{ minWidth: "200px" }}
                >
                  {plan.features.slice(0, 3).map((f) => (
                    <li key={f} style={{ fontSize: "12px", color: "#5B5B7E", display: "flex", gap: "8px" }}>
                      <span style={{ color: "#DB2777" }}>—</span>
                      {f}
                    </li>
                  ))}
                </ul>

                {/* Price */}
                <div className="shrink-0 text-right">
                  <p
                    style={{
                      fontSize: "29px",
                      fontWeight: 500,
                      color: "#1E1B4B",
                      margin: 0,
                      lineHeight: 1.0,
                    }}
                  >
                    {price != null ? `$${price}` : "Custom"}
                  </p>
                  {price != null && (
                    <p style={{ fontSize: "10px", color: "#5B5B7E", marginTop: "4px", letterSpacing: "0.06em" }}>
                      PER MONTH
                    </p>
                  )}
                </div>

                {/* CTA */}
                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handleCTA(e, idx, plan.id)}
                    disabled={isLoading}
                    style={{
                      background: plan.highlight ? "var(--scana-gradient)" : "none",
                      border: plan.highlight ? "none" : "1px solid #1E1B4B",
                      borderRadius: plan.highlight ? "36px" : "22.5px",
                      color: plan.highlight ? "#FFFFFF" : "#1E1B4B",
                      fontSize: plan.highlight ? "14px" : "12px",
                      fontFamily: "var(--font-sans)",
                      letterSpacing: "0.04em",
                      padding: plan.highlight ? "14px 24px" : "7.5px 18px",
                      cursor: "pointer",
                      opacity: isLoading ? 0.6 : 1,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {isLoading ? (
                      <><Loader2 size={12} className="animate-spin" /> Redirecting…</>
                    ) : plan.cta}
                  </button>
                  <Link
                    href={`/pricing/${plan.id}`}
                    style={{
                      fontSize: "10px",
                      color: "#5B5B7E",
                      textAlign: "center",
                      letterSpacing: "0.06em",
                      textDecoration: "none",
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#1E1B4B")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#5B5B7E")}
                  >
                    SEE ALL FEATURES →
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom trust line */}
        <div className="flex flex-wrap gap-8 pt-10">
          {["No contracts", "No contracts", "Cancel any time"].map((t) => (
            <span key={t} style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.10em" }}>
              — {t.toUpperCase()}
            </span>
          ))}
          <Link
            href="/pricing"
            style={{
              marginLeft: "auto",
              fontSize: "12px",
              color: "#5B5B7E",
              letterSpacing: "0.06em",
              textDecoration: "none",
              borderBottom: "1px solid #DDD6FE",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.color = "#1E1B4B";
              (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = "#1E1B4B";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.color = "#5B5B7E";
              (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = "#DDD6FE";
            }}
          >
            FULL PRICING PAGE →
          </Link>
        </div>

      </div>
    </section>
  );
}
