"use client";

import { motion } from "framer-motion";
import { CloudUpload, QrCode, ShieldCheck, Wrench, BarChart3 } from "lucide-react";

const CHIPS = [
  { bg: "#EEF2FF", fg: "#4F46E5" },
  { bg: "#FCE7F3", fg: "#DB2777" },
  { bg: "#FEF3C7", fg: "#D97706" },
  { bg: "#CCFBF1", fg: "#0D9488" },
  { bg: "#F3E8FF", fg: "#9333EA" },
];


const features = [
  {
    num: "01",
    icon: CloudUpload,
    title: "Upload once. AI handles the rest.",
    body: "Drop in your PDF manuals, warranty terms, spare-parts catalogs and service guides. Our AI reads every page, indexes every clause, and makes it all instantly queryable. Add a new product in minutes.",
  },
  {
    num: "02",
    icon: QrCode,
    title: "One QR per SKU.",
    body: "We generate a unique QR code for every product model. Print it on the box. When a customer scans it, they land directly on a chatbot that already knows their exact appliance.",
  },
  {
    num: "03",
    icon: ShieldCheck,
    title: "Zero-agent warranty claims.",
    body: "The chatbot identifies the product, checks warranty status, files the claim and dispatches a technician — all without a single human in the loop. Under 60 seconds.",
  },
  {
    num: "04",
    icon: Wrench,
    title: "Spare parts, identified instantly.",
    body: "Customers describe the fault in plain language. The AI cross-references your parts catalog, surfaces the exact replacement, and links straight to your ordering flow.",
  },
  {
    num: "05",
    icon: BarChart3,
    title: "Dashboard analytics.",
    body: "Track claim volumes, top customer questions, resolution rates and chatbot accuracy — all in one view. Know which products generate the most support load.",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      style={{
        background: "var(--sec-features)",
        fontFamily: "var(--font-sans)",
        paddingTop: "100px",
        paddingBottom: "100px",
      }}
    >
      <div className="w-full px-6 md:px-10">

        {/* Section label + headline */}
        <div
          className="pb-12"
          style={{ borderBottom: "1px dashed #DDD6FE" }}
        >
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "20px" }}
          >
            PLATFORM CAPABILITIES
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
            Your manuals, turned into a 24/7 support team.
          </motion.h2>
        </div>

        {/* Feature rows — full-width typographic list */}
        <div>
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.num}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: i * 0.06, duration: 0.45, ease: "easeOut" }}
                className="flex flex-col md:flex-row md:items-start gap-6 md:gap-12 py-10"
                style={{ borderBottom: "1px dashed #DDD6FE" }}
              >
                {/* Number */}
                <span style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", minWidth: "28px", paddingTop: "4px" }}>
                  {f.num}
                </span>

                {/* Icon */}
                <span
                  style={{
                    width: 38, height: 38, borderRadius: 12, flexShrink: 0,
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    background: CHIPS[(parseInt(f.num, 10) - 1) % CHIPS.length].bg,
                    color: CHIPS[(parseInt(f.num, 10) - 1) % CHIPS.length].fg,
                  }}
                >
                  <Icon size={18} strokeWidth={2} />
                </span>

                {/* Title */}
                <h3
                  className="md:w-72 lg:w-80"
                  style={{
                    fontSize: "clamp(18px, 2.5vw, 24px)",
                    fontWeight: 400,
                    lineHeight: 1.10,
                    color: "#1E1B4B",
                    letterSpacing: "normal",
                    margin: 0,
                    flexShrink: 0,
                  }}
                >
                  {f.title}
                </h3>

                {/* Body */}
                <p
                  style={{
                    fontSize: "14px",
                    lineHeight: 1.6,
                    color: "#1E1B4B",
                    opacity: 0.55,
                    margin: 0,
                    maxWidth: "52ch",
                  }}
                >
                  {f.body}
                </p>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
