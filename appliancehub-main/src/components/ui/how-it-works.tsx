"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Cpu, QrCode } from "lucide-react";

const steps = [
  {
    num: "01",
    icon: Upload,
    title: "You upload your manuals",
    description:
      "Log in to your Scana dashboard. Upload PDF manuals, warranty terms, spare-parts catalogs and service guides for each product. Takes minutes.",
    bullets: [
      "Drag-and-drop PDF upload",
      "Supports multiple models and SKUs",
      "Update manuals any time — AI re-learns instantly",
    ],
  },
  {
    num: "02",
    icon: Cpu,
    title: "AI learns your products",
    description:
      "Our AI reads every page of your uploaded documents. It understands product specs, warranty conditions, common faults and spare-part numbers — ready to answer in seconds.",
    bullets: [
      "Reads and indexes every PDF page",
      "Understands warranty terms and exclusions",
      "Learns part numbers, error codes and fix steps",
    ],
  },
  {
    num: "03",
    icon: QrCode,
    title: "Customer scans, AI handles it",
    description:
      "A QR code goes on every product box. The customer scans it — your branded chatbot opens instantly. Warranty claims, manual look-ups and spare-part orders handled without a call.",
    bullets: [
      "No app download — works in any browser",
      "Identifies product from QR instantly",
      "Warranty claims resolved in under 60 seconds",
    ],
  },
];

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const step = steps[active];
  const Icon = step.icon;

  return (
    <section
      id="how-it-works"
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
            HOW IT WORKS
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
              maxWidth: "18ch",
              margin: 0,
            }}
          >
            Three steps from setup to happy customers.
          </motion.h2>
        </div>

        {/* Step selector */}
        <div className="flex gap-0" style={{ borderBottom: "1px dashed #DDD6FE" }}>
          {steps.map((s, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className="flex items-center gap-3 py-6 pr-10 cursor-pointer transition-opacity duration-200"
              style={{
                background: "none",
                border: "none",
                padding: "24px 40px 24px 0",
                opacity: active === i ? 1 : 0.35,
                fontFamily: "var(--font-sans)",
              }}
            >
              <span style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em" }}>{s.num}</span>
              <span style={{ fontSize: "14px", color: "#1E1B4B", fontWeight: 400 }}>{s.title}</span>
            </button>
          ))}
        </div>

        {/* Content panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex flex-col md:flex-row gap-12 md:gap-20 pt-16 pb-4"
          >
            {/* Left — icon + title */}
            <div className="md:w-72 lg:w-80 shrink-0">
              <Icon
                size={28}
                strokeWidth={1}
                style={{ color: "#1E1B4B", opacity: 0.4, marginBottom: "20px" }}
              />
              <h3
                style={{
                  fontSize: "clamp(18px, 2.5vw, 29px)",
                  fontWeight: 400,
                  lineHeight: 1.09,
                  color: "#1E1B4B",
                  margin: "0 0 20px",
                }}
              >
                {step.title}
              </h3>
              <p
                style={{
                  fontSize: "14px",
                  lineHeight: 1.6,
                  color: "#1E1B4B",
                  opacity: 0.55,
                  margin: 0,
                }}
              >
                {step.description}
              </p>
            </div>

            {/* Right — bullets + navigation */}
            <div className="flex-1">
              <ul className="flex flex-col" style={{ margin: 0, padding: 0, listStyle: "none" }}>
                {step.bullets.map((b, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + i * 0.07 }}
                    className="flex items-start gap-4 py-5"
                    style={{ borderBottom: "1px dashed #DDD6FE" }}
                  >
                    <span style={{ color: "#DB2777", fontSize: "14px", marginTop: "1px" }}>—</span>
                    <span style={{ fontSize: "14px", color: "#1E1B4B", lineHeight: 1.55 }}>{b}</span>
                  </motion.li>
                ))}
              </ul>

              {/* Step nav */}
              <div className="flex items-center gap-4 mt-10">
                {active > 0 && (
                  <button
                    onClick={() => setActive(a => a - 1)}
                    style={{
                      background: "none",
                      border: "1px solid #DDD6FE",
                      borderRadius: "22.5px",
                      color: "#1E1B4B",
                      fontSize: "12px",
                      fontFamily: "var(--font-sans)",
                      letterSpacing: "0.06em",
                      padding: "7.5px 18px",
                      cursor: "pointer",
                    }}
                  >
                    ← PREV
                  </button>
                )}
                {active < steps.length - 1 && (
                  <button
                    onClick={() => setActive(a => a + 1)}
                    style={{
                      background: "var(--scana-gradient)",
                      border: "none",
                      borderRadius: "36px",
                      color: "#FFFFFF", fontWeight: 600,
                      fontSize: "14px",
                      fontFamily: "var(--font-sans)",
                      letterSpacing: "0.04em",
                      padding: "14px 24px",
                      cursor: "pointer",
                    }}
                  >
                    NEXT →
                  </button>
                )}
                {active === steps.length - 1 && (
                  <button
                    onClick={() => setActive(0)}
                    style={{
                      background: "none",
                      border: "1px solid #DDD6FE",
                      borderRadius: "22.5px",
                      color: "#5B5B7E",
                      fontSize: "12px",
                      fontFamily: "var(--font-sans)",
                      letterSpacing: "0.06em",
                      padding: "7.5px 18px",
                      cursor: "pointer",
                    }}
                  >
                    START OVER ↩
                  </button>
                )}
                <span style={{ fontSize: "10px", color: "#5B5B7E", marginLeft: "auto", letterSpacing: "0.08em" }}>
                  {active + 1} / {steps.length}
                </span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
