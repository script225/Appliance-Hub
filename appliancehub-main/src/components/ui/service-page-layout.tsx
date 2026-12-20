"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { ElementType } from "react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import Link from "next/link";

/* ── ORYZO palette ── */
const C  = "#F7F5FF";
const CR = "#1E1B4B";
const MU = "#5B5B7E";
const DV = "#DDD6FE";
const CK = "#EDE9FE";
const AC = "#DB2777";
const FN = "'Plus Jakarta Sans', sans-serif";

export interface ServiceStep {
  number: string;
  title: string;
  description: string;
}

export interface ServiceFeature {
  icon: ElementType;
  title: string;
  description: string;
  color: string;
}

export interface RelatedService {
  label: string;
  href: string;
  icon: ElementType;
  color: string;
}

export interface ServicePageProps {
  accent: string;
  accentLight: string;
  badge: string;
  heading: string;
  subheading: string;
  heroImage: string;
  bullets: string[];
  features: ServiceFeature[];
  steps: ServiceStep[];
  ctaHeading: string;
  ctaBody: string;
  ctaLabel: string;
  ctaHref: string;
  related: RelatedService[];
}

export function ServicePageLayout(props: ServicePageProps) {
  const router = useRouter();
  const {
    badge, heading, subheading, heroImage,
    bullets, features, steps, ctaHeading, ctaBody, ctaLabel, ctaHref,
    related,
  } = props;

  return (
    <div style={{ backgroundColor: C, fontFamily: FN }}>
      <Navbar />

      {/* ── HERO ── */}
      <section
        className="px-6 md:px-10 pt-36 pb-0"
        style={{ borderBottom: `1px dashed ${DV}` }}
      >
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "20px" }}
        >
          {badge.toUpperCase()}
        </motion.p>

        <div className="flex flex-col md:flex-row md:items-end gap-12 pb-16">
          {/* Left — text */}
          <div style={{ flex: 1 }}>
            <motion.h1
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05, duration: 0.55, ease: "easeOut" }}
              style={{
                fontSize: "clamp(32px, 5vw, 51px)", fontWeight: 500,
                lineHeight: 0.92, color: CR, maxWidth: "16ch",
                margin: "0 0 24px", letterSpacing: "normal",
              }}
            >
              {heading}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.5 }}
              style={{ fontSize: "14px", color: MU, lineHeight: 1.65, maxWidth: "44ch", margin: "0 0 28px" }}
            >
              {subheading}
            </motion.p>

            {/* Bullets */}
            <motion.ul
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              style={{ listStyle: "none", padding: 0, margin: "0 0 36px", display: "flex", flexDirection: "column", gap: "10px" }}
            >
              {bullets.map((b) => (
                <li key={b} style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                  <span style={{ color: AC, flexShrink: 0, fontSize: "13px", lineHeight: "20px" }}>—</span>
                  <span style={{ fontSize: "13px", color: MU, lineHeight: 1.5 }}>{b}</span>
                </li>
              ))}
            </motion.ul>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ delay: 0.28, duration: 0.5 }}
              style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}
            >
              <button
                onClick={() => router.push(ctaHref)}
                style={{
                  background: CR, border: "none", borderRadius: "36px",
                  color: C, fontSize: "13px", fontFamily: FN,
                  letterSpacing: "0.04em", padding: "13px 24px", cursor: "pointer",
                  transition: "opacity 0.2s",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.8")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
              >
                {ctaLabel}
              </button>
              <button
                onClick={() => router.push("/faq")}
                style={{
                  background: "none", border: `1px solid ${DV}`, borderRadius: "22.5px",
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
                LEARN MORE →
              </button>
            </motion.div>
          </div>

          {/* Right — hero image */}
          <motion.div
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.6, ease: [0.2, 0, 0, 1] }}
            style={{ flex: 1, maxWidth: "520px" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroImage} alt={heading}
              style={{
                width: "100%", aspectRatio: "4/3",
                objectFit: "cover", display: "block",
                border: `1px solid ${DV}`,
              }}
            />
          </motion.div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="px-6 md:px-10 py-24" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "16px" }}
        >
          FEATURES
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          style={{ fontSize: "clamp(24px, 4vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: CR, margin: "0 0 48px" }}
        >
          Everything you need, built in.
        </motion.h2>

        {/* Features as typographic rows */}
        <div style={{ borderTop: `1px dashed ${DV}` }}>
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
              className="flex flex-col md:flex-row md:items-start gap-6"
              style={{ padding: "28px 0", borderBottom: `1px dashed ${DV}` }}
            >
              <div style={{ width: "32px", flexShrink: 0 }}>
                <span style={{ fontSize: "10px", color: MU, letterSpacing: "0.10em" }}>
                  0{i + 1}
                </span>
              </div>
              <f.icon size={16} style={{ color: AC, flexShrink: 0, marginTop: "2px" }} />
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: "14px", fontWeight: 500, color: CR, margin: "0 0 6px" }}>{f.title}</p>
                <p style={{ fontSize: "13px", color: MU, lineHeight: 1.65, margin: 0 }}>{f.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="px-6 md:px-10 py-24" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "16px" }}
        >
          HOW IT WORKS
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          style={{ fontSize: "clamp(24px, 4vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: CR, margin: "0 0 48px" }}
        >
          Three steps to done.
        </motion.h2>

        <div style={{ borderTop: `1px dashed ${DV}` }}>
          {steps.map((s, i) => (
            <motion.div
              key={s.number}
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              className="flex items-start gap-8"
              style={{ padding: "28px 0", borderBottom: `1px dashed ${DV}` }}
            >
              <span style={{ fontSize: "clamp(20px, 3vw, 29px)", fontWeight: 500, color: DV, lineHeight: 1, flexShrink: 0, minWidth: "32px" }}>
                {s.number}
              </span>
              <div>
                <p style={{ fontSize: "14px", fontWeight: 500, color: CR, margin: "0 0 6px" }}>{s.title}</p>
                <p style={{ fontSize: "13px", color: MU, lineHeight: 1.65, margin: 0 }}>{s.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="px-6 md:px-10 py-24" style={{ background: "var(--sec-band)", borderBottom: `1px dashed ${DV}` }}>
        <motion.div
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="max-w-2xl"
        >
          <p style={{ fontSize: "10px", color: AC, letterSpacing: "0.12em", marginBottom: "16px" }}>GET STARTED</p>
          <h2 style={{ fontSize: "clamp(24px, 4vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: CR, margin: "0 0 16px" }}>
            {ctaHeading}
          </h2>
          <p style={{ fontSize: "14px", color: MU, lineHeight: 1.6, maxWidth: "42ch", margin: "0 0 32px" }}>
            {ctaBody}
          </p>
          <button
            onClick={() => router.push(ctaHref)}
            style={{
              background: CR, border: "none", borderRadius: "36px",
              color: C, fontSize: "13px", fontFamily: FN,
              letterSpacing: "0.04em", padding: "13px 28px", cursor: "pointer",
              transition: "opacity 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.8")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
          >
            {ctaLabel}
          </button>
        </motion.div>
      </section>

      {/* ── RELATED SERVICES ── */}
      <section className="px-6 md:px-10 py-16" style={{ borderBottom: `1px dashed ${DV}` }}>
        <p style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "24px" }}>
          ALSO EXPLORE
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-0" style={{ borderTop: `1px dashed ${DV}` }}>
          {related.map((r, i) => (
            <Link
              key={r.label}
              href={r.href}
              className="flex items-center gap-3 group"
              style={{
                padding: "20px 0",
                borderBottom: `1px dashed ${DV}`,
                borderRight: i < related.length - 1 ? `1px dashed ${DV}` : "none",
                paddingRight: "24px",
                paddingLeft: i > 0 ? "24px" : "0",
                textDecoration: "none",
                transition: "opacity 0.2s",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "0.7")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "1")}
            >
              <r.icon size={14} style={{ color: AC, flexShrink: 0 }} />
              <span style={{ fontSize: "12px", color: CR, letterSpacing: "0.04em" }}>{r.label}</span>
              <span style={{ marginLeft: "auto", color: DV, fontSize: "12px" }}>→</span>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
