"use client";

import { motion } from "framer-motion";
import { Smartphone, FolderLock, Zap, BadgeCheck, Puzzle, Layers } from "lucide-react";

const CHIPS = [
  { bg: "#EEF2FF", fg: "#4F46E5" },
  { bg: "#FCE7F3", fg: "#DB2777" },
  { bg: "#FEF3C7", fg: "#D97706" },
  { bg: "#CCFBF1", fg: "#0D9488" },
  { bg: "#F3E8FF", fg: "#9333EA" },
];

const reasons = [
  {
    icon: Layers,
    title: "One place for every brand",
    body: "Stop juggling a different helpline, app and website for each appliance. Every major brand in your home, managed together.",
  },
  {
    icon: Smartphone,
    title: "No app, no sign-up to start",
    body: "Scan the QR code on your appliance and you’re in. Works in any phone browser.",
  },
  {
    icon: Zap,
    title: "Answers in seconds, 24/7",
    body: "No hold music, no office hours. The AI already knows your exact model before you type a word.",
  },
  {
    icon: FolderLock,
    title: "Your paperwork, never lost",
    body: "Invoices, warranty cards and serial numbers stored securely in the cloud — ready whenever you need to claim.",
  },
  {
    icon: Puzzle,
    title: "The right part, first time",
    body: "Compatible spare parts matched to your model number, from certified suppliers.",
  },
  {
    icon: BadgeCheck,
    title: "Certified technicians, upfront prices",
    body: "When a repair needs a pro, you see real availability and the price before you confirm.",
  },
];

export function WhyChooseUs() {
  return (
    <section
      id="why-us"
      style={{
        background: "var(--sec-how)",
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
            WHY SCANA
          </motion.p>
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
              maxWidth: "20ch",
              margin: 0,
            }}
          >
            Appliance support that works the way you live.
          </motion.h2>
        </div>

        {/* Reasons grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map((r, i) => {
            const Icon = r.icon;
            const chip = CHIPS[i % CHIPS.length];
            return (
              <motion.div
                key={r.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: i * 0.06, duration: 0.45, ease: "easeOut" }}
                className="py-10 sm:pr-10"
                style={{ borderBottom: "1px dashed #DDD6FE" }}
              >
                <span
                  style={{
                    width: 38, height: 38, borderRadius: 12,
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    background: chip.bg, color: chip.fg, marginBottom: "20px",
                  }}
                >
                  <Icon size={18} strokeWidth={2} />
                </span>
                <h3 style={{ fontSize: "clamp(18px, 2vw, 22px)", fontWeight: 400, lineHeight: 1.15, color: "#1E1B4B", margin: "0 0 10px" }}>
                  {r.title}
                </h3>
                <p style={{ fontSize: "14px", lineHeight: 1.6, color: "#1E1B4B", opacity: 0.55, margin: 0, maxWidth: "40ch" }}>
                  {r.body}
                </p>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
