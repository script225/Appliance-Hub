"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, Video, Mail, ChevronDown, Send, Check, ArrowRight,
  Key, Upload, QrCode, ShieldCheck, LifeBuoy,
} from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle, secondaryButton, secondaryButtonStyle } from "@/components/dashboard/page-header";
import { Panel, SearchBox, cardStyle } from "@/components/dashboard/ui";

const FAQS = [
  {
    q: "How do I add a new appliance to my dashboard?",
    a: "Click the 'Add appliance' button on the Dashboard or My Appliances page. Fill in the product name, model number and SKU, then upload your PDF documents. The AI will start indexing them immediately — your chatbot goes live within minutes.",
  },
  {
    q: "What types of PDF documents should I upload?",
    a: "We recommend uploading: user manuals, warranty terms & conditions, spare parts catalogs, error code guides, and service & installation manuals. The more documents you upload, the more accurately the AI can answer customer questions.",
  },
  {
    q: "How long does AI training take after uploading a PDF?",
    a: "Indexing typically takes 1–5 minutes depending on document size. During this time your appliance shows a 'Training' status badge. Once complete, the chatbot goes live automatically — no action needed from you.",
  },
  {
    q: "Can I customise the chatbot's appearance?",
    a: "Yes. On any appliance's detail page, go to the 'Configure Bot' tab. You can set the bot's name, welcome message, and brand color. Changes apply instantly and show in the live preview.",
  },
  {
    q: "Where do I find the QR code to print on product packaging?",
    a: "Open an appliance's detail page and go to the 'Overview' tab. You'll see a QR code with a download button — download it as an SVG or PNG and include it on the product box, manual cover, or inside the packaging.",
  },
  {
    q: "How does the AI handle warranty claims?",
    a: "When a customer scans the QR and reports a fault, the AI checks warranty validity from your uploaded documents, collects the fault description, files a claim record, and dispatches a technician notification — all automatically. You can view all claims in the 'Claim History' tab for each appliance.",
  },
  {
    q: "Can I add team members to my account?",
    a: "Yes. Go to Settings → Team and use the invite form. Team members can be assigned Viewer, Editor, or Admin roles. Viewers can read data; Editors can manage appliances and documents; Admins have full access.",
  },
  {
    q: "What happens if the AI can't answer a customer question?",
    a: "If the AI cannot confidently answer from your uploaded documents, it tells the customer it will escalate to a support agent and logs the question. You'll receive a notification (if enabled) so your team can follow up. We also show these gaps in your Analytics dashboard to help you improve your documentation.",
  },
];

const SUPPORT_EMAIL = "support@scana.in";

function mailto(subject: string, body: string) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const DOCS = [
  { icon: Upload,      title: "Add your first product", desc: "Create a product and upload its manual.",       link: "/dashboard/appliances", color: "#6366F1" },
  { icon: QrCode,      title: "Print your QR codes",    desc: "Download each product's QR for its packaging.", link: "/dashboard/appliances", color: "#DB2777" },
  { icon: ShieldCheck, title: "Warranty claims FAQ",    desc: "How the AI handles claims end-to-end.",          link: "/faq",                  color: "#059669" },
  { icon: Key,         title: "API keys & webhooks",    desc: "Connect Scana to your own systems.",             link: "/dashboard/settings",   color: "#D97706" },
];

const TOPICS = ["Getting started", "PDF upload / AI training", "Warranty claims", "Chatbot setup", "Billing & plan", "API & webhooks", "Other"];

const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
const inputStyle = { backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)", fontFamily: "var(--font-sans)" } as const;

// ── FAQ item ──────────────────────────────────────────────────────────
function FaqItem({ q, a, i }: { q: string; a: string; i: number }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.04, duration: 0.35 }}
      className="rounded-xl overflow-hidden"
      style={{
        backgroundColor: "var(--color-card)",
        border: "1px solid var(--color-border)",
        boxShadow: open ? "var(--shadow-md)" : "var(--shadow-sm)",
      }}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{q}</span>
        <ChevronDown
          size={15}
          className="shrink-0 transition-transform duration-200"
          style={{ color: "var(--color-muted)", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: "hidden" }}
          >
            <p className="px-5 pb-4 text-sm leading-relaxed" style={{ color: "var(--color-sub)" }}>
              {a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────
export default function SupportPage() {
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [opened, setOpened]   = useState(false);
  const [faqQuery, setFaqQuery] = useState("");

  const q = faqQuery.trim().toLowerCase();
  const visibleFaqs = q ? FAQS.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) : FAQS;

  // There's no support-ticket API yet, so hand the message to the user's email app
  // rather than pretending it was sent.
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    window.location.href = mailto(`[${subject}] ${name}`, `${message}\n\n—\n${name}\n${email}`);
    setOpened(true);
    setTimeout(() => setOpened(false), 4000);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>

      <PageHeader
        icon={LifeBuoy}
        title="Help & Support"
        subtitle="Guides, answers to common questions, and a direct line to our team."
        color="#DB2777"
      />

      {/* Quick links */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {DOCS.map(({ icon: Icon, title, desc, link, color }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.35 }}
            whileHover={{ y: -3 }}
          >
            <Link
              href={link}
              className="group h-full flex flex-col gap-3 p-5 rounded-2xl transition-shadow hover:shadow-[var(--shadow-md)]"
              style={cardStyle}
            >
              <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${color}, ${color}B3)` }}>
                <Icon size={17} color="#FFFFFF" strokeWidth={1.9} />
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{title}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>{desc}</p>
              </div>
              <span className="flex items-center gap-1 text-xs font-semibold" style={{ color }}>
                Open <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Support channels */}
      <div
        className="rounded-2xl p-5 sm:p-6 mb-8 flex flex-col md:flex-row md:items-center gap-5"
        style={{ background: "linear-gradient(135deg, #EEF2FF, #FCE7F3)", border: "1px solid #E0E7FF" }}
      >
        <div className="flex-1">
          <p className="font-bold" style={{ color: "var(--color-text)" }}>Talk to the Scana team</p>
          <p className="text-sm mt-0.5" style={{ color: "var(--color-sub)" }}>
            Email {SUPPORT_EMAIL} — we reply within 4 business hours, Mon–Fri.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={mailto("Onboarding call request", "Hi Scana team,\n\nI'd like to book a 30-minute onboarding call. Times that work for me:\n\n")}
            className={secondaryButton} style={secondaryButtonStyle}>
            <Video size={15} /> Request a call
          </a>
          <a href={mailto("Support request", "")} className={primaryButton} style={primaryButtonStyle}>
            <Mail size={15} /> Email support
          </a>
        </div>
      </div>

      {/* Main content: FAQ + contact form */}
      <div className="grid lg:grid-cols-[1fr_380px] gap-6">

        {/* FAQ */}
        <Panel title={<span className="flex items-center gap-2"><BookOpen size={15} style={{ color: "var(--color-primary)" }} /> Frequently asked questions</span>}
          subtitle={`${FAQS.length} answers`}>
          <div className="mb-4">
            <SearchBox value={faqQuery} onChange={setFaqQuery} placeholder="Search the FAQ…" />
          </div>
          <div className="flex flex-col gap-2">
            {visibleFaqs.length === 0 ? (
              <p className="text-sm py-6 text-center" style={{ color: "var(--color-muted)" }}>
                No answers match — send us a message instead.
              </p>
            ) : visibleFaqs.map((f, i) => <FaqItem key={f.q} q={f.q} a={f.a} i={i} />)}
          </div>
        </Panel>

        {/* Contact form */}
        <div>
          <div className="rounded-2xl p-6 lg:sticky lg:top-20" style={cardStyle}>
            <div className="flex items-center gap-2 mb-1">
              <Send size={14} style={{ color: "var(--color-primary)" }} />
              <h2 className="text-sm font-bold" style={{ color: "var(--color-text)" }}>Send us a message</h2>
            </div>
            <p className="text-xs mb-5" style={{ color: "var(--color-muted)" }}>
              This opens your email app with the message ready to send to {SUPPORT_EMAIL}.
            </p>

            <form onSubmit={handleSend} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: "Your name", val: name,  set: setName,  ph: "James M.",          type: "text"  },
                  { label: "Email",     val: email, set: setEmail, ph: "james@company.com", type: "email" },
                ].map((f) => (
                  <div key={f.label}>
                    <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-text)" }}>{f.label}</label>
                    <input type={f.type} value={f.val} onChange={(e) => f.set(e.target.value)}
                      placeholder={f.ph} required className={inputClass} style={inputStyle} />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-text)" }}>Topic</label>
                <div className="flex flex-wrap gap-1.5">
                  {TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSubject(t)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors"
                      style={{
                        background: subject === t ? "var(--scana-gradient)" : "var(--color-bg)",
                        color: subject === t ? "#FFFFFF" : "var(--color-sub)",
                        border: `1px solid ${subject === t ? "transparent" : "var(--color-border)"}`,
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-text)" }}>Message</label>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your issue in as much detail as possible…"
                  rows={5} required className={`${inputClass} resize-none`} style={inputStyle} />
              </div>

              <button type="submit" disabled={!subject}
                className={`${primaryButton} justify-center w-full disabled:opacity-60`} style={primaryButtonStyle}>
                {opened ? <Check size={14} /> : <Send size={13} />}
                {opened ? "Opened in your email app" : subject ? "Write email" : "Pick a topic first"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
