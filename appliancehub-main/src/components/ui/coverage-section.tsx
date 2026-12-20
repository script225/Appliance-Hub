"use client";

import { motion } from "framer-motion";
import {
  Refrigerator, WashingMachine, AirVent, Microwave, Tv, Droplets,
  Bot, ClipboardCheck, UserCog,
} from "lucide-react";

const CHIPS = [
  { bg: "#EEF2FF", fg: "#4F46E5" },
  { bg: "#FCE7F3", fg: "#DB2777" },
  { bg: "#FEF3C7", fg: "#D97706" },
  { bg: "#CCFBF1", fg: "#0D9488" },
  { bg: "#F3E8FF", fg: "#9333EA" },
];

const categories = [
  { icon: Refrigerator,   label: "Refrigeration",  items: "Refrigerators · Freezers · Wine coolers" },
  { icon: WashingMachine, label: "Laundry",        items: "Washing machines · Dryers · Washer-dryers" },
  { icon: AirVent,        label: "Cooling & air",  items: "Air conditioners · Air purifiers · Coolers" },
  { icon: Microwave,      label: "Kitchen",        items: "Microwaves · Ovens · Dishwashers · Chimneys" },
  { icon: Droplets,       label: "Water",          items: "Water purifiers · Geysers · Heaters" },
  { icon: Tv,             label: "Entertainment",  items: "TVs · Soundbars · Smart home devices" },
];

// Support "classes" — from instant self-serve up to an in-home technician visit.
const tiers = [
  {
    level: "LEVEL 1",
    icon: Bot,
    title: "Self-serve, instantly",
    when: "For quick questions & small fixes",
    points: [
      "24/7 AI assistant that knows your exact model",
      "Step-by-step troubleshooting for error codes",
      "Your manual, searchable in plain language",
    ],
  },
  {
    level: "LEVEL 2",
    icon: ClipboardCheck,
    title: "Assisted, done for you",
    when: "When paperwork gets in the way",
    points: [
      "Digital warranty registration in one scan",
      "Warranty claims filed and tracked for you",
      "The right spare part, matched to your model",
    ],
  },
  {
    level: "LEVEL 3",
    icon: UserCog,
    title: "Expert, at your door",
    when: "When it needs a professional",
    points: [
      "Certified technician visits, booked online",
      "Upfront pricing before anyone arrives",
      "Live status from booking to repair",
    ],
  },
];

const problems = [
  {
    problem: "“I lost the warranty card and the bill.”",
    answer: "Scan once and your warranty, invoice and serial number are stored digitally — always one tap away.",
  },
  {
    problem: "“The machine is showing an error code I don’t understand.”",
    answer: "Ask the AI. It knows what that code means on your model and walks you through the fix.",
  },
  {
    problem: "“I spent an hour on hold with the brand’s helpline.”",
    answer: "No queues. Answers arrive in seconds, and claims get filed without a phone call.",
  },
  {
    problem: "“I don’t know which part to buy.”",
    answer: "Describe the fault. Scana identifies the compatible part for your exact model and links you to order it.",
  },
  {
    problem: "“The technician never showed up — and the price was a surprise.”",
    answer: "Book certified technicians with real-time slots, upfront pricing and instant confirmation.",
  },
  {
    problem: "“Every appliance has a different app, website and number.”",
    answer: "One place for every appliance and every major brand in your home.",
  },
];

const eyebrow = { fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "20px" } as const;
const heading = {
  fontSize: "clamp(28px, 4.5vw, 41px)",
  fontWeight: 500,
  lineHeight: 1.00,
  color: "#1E1B4B",
  letterSpacing: "normal",
  margin: 0,
} as const;

export function CoverageSection() {
  return (
    <section
      id="coverage"
      style={{
        background: "var(--sec-features)",
        fontFamily: "var(--font-sans)",
        paddingTop: "100px",
        paddingBottom: "100px",
      }}
    >
      <div className="w-full px-6 md:px-10">

        {/* Header */}
        <div className="pb-12" style={{ borderBottom: "1px dashed #DDD6FE" }}>
          <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} style={eyebrow}>
            WHAT YOU GET
          </motion.p>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <motion.h2
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.05, duration: 0.5, ease: "easeOut" }}
              style={{ ...heading, maxWidth: "22ch" }}
            >
              Support for every appliance in your home — from unboxing to repair.
            </motion.h2>
            <p style={{ fontSize: "14px", color: "#5B5B7E", maxWidth: "36ch", margin: 0 }}>
              Three levels of help, so you get exactly as much support as the problem needs.
            </p>
          </div>
        </div>

        {/* Appliance categories */}
        <div className="py-12" style={{ borderBottom: "1px dashed #DDD6FE" }}>
          <p style={{ ...eyebrow, marginBottom: "24px" }}>APPLIANCES COVERED</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((c, i) => {
              const Icon = c.icon;
              const chip = CHIPS[i % CHIPS.length];
              return (
                <motion.div
                  key={c.label}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ delay: i * 0.05, duration: 0.4, ease: "easeOut" }}
                  className="flex items-start gap-4 p-5"
                  style={{ background: "#FFFFFF", border: "1px solid #EDE9FE", borderRadius: 16 }}
                >
                  <span
                    style={{
                      width: 38, height: 38, borderRadius: 12, flexShrink: 0,
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      background: chip.bg, color: chip.fg,
                    }}
                  >
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: 500, color: "#1E1B4B", margin: 0 }}>{c.label}</h3>
                    <p style={{ fontSize: "13px", color: "#5B5B7E", margin: "4px 0 0", lineHeight: 1.5 }}>{c.items}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Support tiers */}
        <div className="py-12" style={{ borderBottom: "1px dashed #DDD6FE" }}>
          <p style={{ ...eyebrow, marginBottom: "24px" }}>TYPES OF SUPPORT</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {tiers.map((t, i) => {
              const Icon = t.icon;
              const chip = CHIPS[i % CHIPS.length];
              return (
                <motion.div
                  key={t.level}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ delay: i * 0.08, duration: 0.45, ease: "easeOut" }}
                  className="flex flex-col p-6"
                  style={{ background: "#FFFFFF", border: "1px solid #EDE9FE", borderRadius: 20 }}
                >
                  <div className="flex items-center justify-between mb-6">
                    <span
                      style={{
                        width: 40, height: 40, borderRadius: 12,
                        display: "inline-flex", alignItems: "center", justifyContent: "center",
                        background: chip.bg, color: chip.fg,
                      }}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span style={{ fontSize: "10px", color: chip.fg, letterSpacing: "0.12em", fontWeight: 600 }}>
                      {t.level}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "20px", fontWeight: 500, color: "#1E1B4B", margin: 0, lineHeight: 1.2 }}>{t.title}</h3>
                  <p style={{ fontSize: "12px", color: "#5B5B7E", margin: "6px 0 20px" }}>{t.when}</p>
                  <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
                    {t.points.map((p) => (
                      <li
                        key={p}
                        className="flex items-start gap-3 py-3"
                        style={{ borderTop: "1px dashed #DDD6FE" }}
                      >
                        <span style={{ color: "#DB2777", fontSize: "14px" }}>—</span>
                        <span style={{ fontSize: "14px", color: "#1E1B4B", lineHeight: 1.5 }}>{p}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Problems solved */}
        <div className="pt-12">
          <p style={{ ...eyebrow, marginBottom: "24px" }}>PROBLEMS WE SOLVE</p>
          {problems.map((p, i) => (
            <motion.div
              key={p.problem}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.05, duration: 0.4, ease: "easeOut" }}
              className="flex flex-col md:flex-row md:items-center gap-3 md:gap-10 py-6"
              style={{ borderBottom: "1px dashed #DDD6FE" }}
            >
              <p
                className="md:w-[42%] shrink-0"
                style={{ fontSize: "clamp(16px, 2vw, 20px)", color: "#1E1B4B", margin: 0, lineHeight: 1.3, opacity: 0.55 }}
              >
                {p.problem}
              </p>
              <span className="hidden md:inline" style={{ color: "#DB2777", fontSize: "18px" }}>→</span>
              <p style={{ fontSize: "14px", color: "#1E1B4B", margin: 0, lineHeight: 1.55, maxWidth: "52ch" }}>
                {p.answer}
              </p>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
