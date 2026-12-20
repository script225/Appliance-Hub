"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldCheck, MessageCircle, BookOpen, Package, CalendarClock } from "lucide-react";

const CHIPS = [
  { bg: "#EEF2FF", fg: "#4F46E5" },
  { bg: "#FCE7F3", fg: "#DB2777" },
  { bg: "#FEF3C7", fg: "#D97706" },
  { bg: "#CCFBF1", fg: "#0D9488" },
  { bg: "#F3E8FF", fg: "#9333EA" },
];


const services = [
  {
    num: "01",
    icon: ShieldCheck,
    label: "Warranty Registration",
    href: "/services/warranty-registration",
    tagline: "60-second digital registration",
    description:
      "Replace paper warranty cards with a one-scan QR flow. Serial numbers, purchase dates, and coverage are captured automatically and stored in the cloud.",
    stat: { value: "99%", label: "completion rate" },
  },
  {
    num: "02",
    icon: MessageCircle,
    label: "AI Chatbot Support",
    href: "/services/ai-chatbot",
    tagline: "24/7 intelligent support",
    description:
      "An AI trained on 50,000+ manuals answers fault diagnosis, troubleshooting, and warranty questions instantly — resolving 80% of tickets without a human agent.",
    stat: { value: "80%", label: "first-contact resolution" },
  },
  {
    num: "03",
    icon: BookOpen,
    label: "Manuals & FAQs",
    href: "/services/manuals-faqs",
    tagline: "Instant model-specific docs",
    description:
      "Deliver the exact manual for every product the moment it's scanned. AI-powered search lets customers find answers without reading a single page.",
    stat: { value: "45%", label: "fewer support contacts" },
  },
  {
    num: "04",
    icon: Package,
    label: "Spare Parts Ordering",
    href: "/services/spare-parts",
    tagline: "Right part, right model",
    description:
      "AI identifies the correct compatible part from the fault description and model number. Customers order directly from certified suppliers with next-day delivery.",
    stat: { value: "$12", label: "avg. revenue / appliance / yr" },
  },
  {
    num: "05",
    icon: CalendarClock,
    label: "Service Booking",
    href: "/services/service-booking",
    tagline: "Certified technicians on demand",
    description:
      "When a repair needs a professional, customers book a certified technician directly — real-time availability, upfront pricing, instant confirmation.",
    stat: { value: "4.8★", label: "avg. customer satisfaction" },
  },
];

export function ServicesSection() {
  return (
    <section
      id="services"
      style={{
        background: "var(--sec-services)",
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
            SERVICES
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
                maxWidth: "20ch",
                margin: 0,
              }}
            >
              Everything your customers need, built into one QR code.
            </motion.h2>
            <p style={{ fontSize: "14px", color: "#5B5B7E", maxWidth: "36ch", margin: 0 }}>
              Five services. One sticker. Zero friction.
            </p>
          </div>
        </div>

        {/* Service rows */}
        {services.map((svc, i) => {
          const Icon = svc.icon;
          return (
            <motion.div
              key={svc.num}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.06, duration: 0.4, ease: "easeOut" }}
            >
              <Link
                href={svc.href}
                className="group flex flex-col md:flex-row md:items-center gap-4 md:gap-10 py-8"
                style={{
                  borderBottom: "1px dashed #DDD6FE",
                  textDecoration: "none",
                  display: "flex",
                }}
              >
                {/* Number */}
                <span style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", minWidth: "28px" }}>
                  {svc.num}
                </span>

                {/* Icon */}
                <span
                  style={{
                    width: 36, height: 36, borderRadius: 12, flexShrink: 0,
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    background: CHIPS[(parseInt(svc.num, 10) - 1) % CHIPS.length].bg,
                    color: CHIPS[(parseInt(svc.num, 10) - 1) % CHIPS.length].fg,
                  }}
                >
                  <Icon size={16} strokeWidth={2} />
                </span>

                {/* Label */}
                <h3
                  className="md:w-56 lg:w-64 group-hover:opacity-60 transition-opacity duration-200"
                  style={{
                    fontSize: "18px",
                    fontWeight: 400,
                    lineHeight: 1.20,
                    color: "#1E1B4B",
                    margin: 0,
                    flexShrink: 0,
                  }}
                >
                  {svc.label}
                </h3>

                {/* Tagline */}
                <span style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.08em", flexShrink: 0 }}>
                  {svc.tagline.toUpperCase()}
                </span>

                {/* Description */}
                <p
                  className="flex-1"
                  style={{
                    fontSize: "14px",
                    lineHeight: 1.55,
                    color: "#1E1B4B",
                    opacity: 0.45,
                    margin: 0,
                    maxWidth: "48ch",
                  }}
                >
                  {svc.description}
                </p>

                {/* Stat */}
                <div className="text-right ml-auto shrink-0">
                  <p style={{ fontSize: "24px", fontWeight: 500, color: "#1E1B4B", margin: 0, lineHeight: 1.0 }}>
                    {svc.stat.value}
                  </p>
                  <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.06em", marginTop: "4px" }}>
                    {svc.stat.label.toUpperCase()}
                  </p>
                </div>

                {/* Arrow */}
                <span
                  className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{ color: "#DB2777", fontSize: "18px" }}
                >
                  →
                </span>
              </Link>
            </motion.div>
          );
        })}

      </div>
    </section>
  );
}
