"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";

const C  = "#F7F5FF";
const CR = "#1E1B4B";
const MU = "#5B5B7E";
const DV = "#DDD6FE";
const CK = "#EDE9FE";
const AC = "#DB2777";
const FN = "'Plus Jakarta Sans', sans-serif";

const faqs = [
  { q: "What is Scana?",
    a: "Scana is a smart appliance support platform that lets brands attach a QR code to any product. When customers scan it, they instantly get warranty registration, claim filing, manual downloads, spare parts ordering, and AI chat support — all in one place." },
  { q: "How do I register my appliance warranty?",
    a: "Simply scan the QR code on your appliance with your phone camera, or visit the product page and click 'Register Warranty'. The process takes under 60 seconds. No paperwork, no waiting." },
  { q: "How do I file a warranty claim?",
    a: "After registering your appliance, go to your dashboard, select the appliance, and click 'File Claim'. Our AI will guide you through the process and automatically match your issue with your coverage. Most claims are processed within 24 hours." },
  { q: "Where can I download my appliance manual?",
    a: "Manuals are available instantly after scanning the QR code on your appliance, or through your dashboard under the Appliances section. We support PDF, interactive web, and video formats." },
  { q: "Is Scana free for consumers?",
    a: "Yes — Scana is completely free for end consumers. There are no fees to scan, register a warranty, download a manual, or chat with the AI assistant. Brands pay for the platform." },
  { q: "Which brands and appliances are supported?",
    a: "Scana works with any brand that has deployed our QR stickers. We currently partner with 120+ brands across home appliances, electronics, HVAC, and more." },
  { q: "How do I order spare parts?",
    a: "From the appliance detail page, click 'Order Parts'. Our AI identifies the correct compatible parts for your exact model and connects you with certified suppliers." },
  { q: "How does the AI chatbot work?",
    a: "Our AI assistant is trained on tens of thousands of appliance manuals, troubleshooting guides, and support transcripts. It can diagnose faults, walk you through fixes, file claims on your behalf, and escalate to a human agent when needed." },
  { q: "Is my personal data safe?",
    a: "Yes. We use industry-standard AES-256 encryption at rest and TLS 1.3 in transit. We are GDPR-compliant and never sell your data to third parties. See our Privacy Policy for full details." },
  { q: "How do I cancel my subscription? (Brands)",
    a: "Business accounts can cancel at any time from Settings → Billing → Cancel Plan. Your data is retained for 30 days after cancellation so you can export it. No cancellation fees." },
  { q: "What payment methods do you accept?",
    a: "We accept all major credit and debit cards (Visa, Mastercard, Amex), and bank transfers for annual Enterprise plans. Payments are processed securely through Stripe." },
  { q: "How quickly can businesses go live?",
    a: "Most brands are live within 24 hours — upload your products, generate QR codes, and print stickers. No engineering work required." },
];

export default function FAQPage() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div style={{ backgroundColor: C, minHeight: "100vh", fontFamily: FN }}>
      <Navbar />

      {/* Header */}
      <section className="px-6 md:px-10 pt-36 pb-16" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "20px" }}
        >
          HELP
        </motion.p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.5, ease: "easeOut" }}
            style={{ fontSize: "clamp(32px, 5vw, 51px)", fontWeight: 500, lineHeight: 0.92,
              color: CR, maxWidth: "14ch", margin: 0 }}
          >
            Frequently Asked Questions
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
            style={{ fontSize: "14px", color: MU, lineHeight: 1.6, maxWidth: "38ch" }}
          >
            Can&apos;t find your answer?{" "}
            <a href="mailto:support@scana.in"
              style={{ color: CR, borderBottom: `1px solid ${DV}` }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CR)}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV)}
            >
              Email support
            </a>
          </motion.p>
        </div>
      </section>

      {/* Accordion */}
      <section className="px-6 md:px-10 py-16 max-w-4xl" style={{ borderTop: `1px dashed ${DV}` }}>
        {faqs.map(({ q, a }, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.03, duration: 0.35 }}
            style={{ borderBottom: `1px dashed ${DV}` }}
          >
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="w-full text-left flex items-start justify-between gap-6"
              style={{ padding: "20px 0", background: "none", border: "none", cursor: "pointer", fontFamily: FN }}
            >
              <span style={{ fontSize: "14px", fontWeight: 500, color: CR, lineHeight: 1.4 }}>{q}</span>
              <ChevronDown size={14} style={{
                color: MU, flexShrink: 0, marginTop: "4px",
                transform: open === i ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.2s ease",
              }} />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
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
          </motion.div>
        ))}
      </section>

      {/* Bottom CTA */}
      <section className="px-6 md:px-10 py-20" style={{ background: "var(--sec-band)" }}>
        <p style={{ fontSize: "10px", color: AC, letterSpacing: "0.12em", marginBottom: "16px" }}>SUPPORT</p>
        <h2 style={{ fontSize: "clamp(24px, 3.5vw, 36px)", fontWeight: 500, color: CR, margin: "0 0 16px" }}>
          Still have questions?
        </h2>
        <p style={{ fontSize: "14px", color: MU, lineHeight: 1.6, maxWidth: "40ch", margin: "0 0 32px" }}>
          Our support team is available Monday–Friday, 9am–6pm PT.
        </p>
        <a
          href="mailto:support@scana.in"
          style={{
            display: "inline-block",
            background: CR, border: "none", borderRadius: "36px",
            color: C, fontSize: "13px", fontFamily: FN,
            letterSpacing: "0.04em", padding: "12px 24px",
            textDecoration: "none", transition: "opacity 0.2s",
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "0.8")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.opacity = "1")}
        >
          CONTACT SUPPORT
        </a>
      </section>

      <Footer />
    </div>
  );
}
