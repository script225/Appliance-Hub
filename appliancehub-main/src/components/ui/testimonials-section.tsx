"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

// PLACEHOLDER CONTENT — replace with real customer quotes, names and photos
// (with their consent), then set USING_REAL_TESTIMONIALS to true.
// Until then the section only renders in development, so invented reviews
// never appear on the live site.
const USING_REAL_TESTIMONIALS = false;
const testimonials = [
  {
    name: "Priya S.",
    role: "Homeowner",
    appliance: "Washing machine",
    photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&q=80",
    quote: "The machine threw an error code on a Sunday. I scanned the sticker, the AI told me exactly what it meant, and I fixed the drain filter myself in ten minutes.",
  },
  {
    name: "Rahul M.",
    role: "First-time renter",
    appliance: "Refrigerator",
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&q=80",
    quote: "I had no idea where the bill was. My warranty was already saved from when I registered, so the claim took about a minute.",
  },
  {
    name: "Anita K.",
    role: "Parent of three",
    appliance: "Dishwasher",
    photo: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&q=80",
    quote: "Booked a technician for the next morning with the price shown upfront. No calls, no surprises.",
  },
  {
    name: "Vikram R.",
    role: "Home-office worker",
    appliance: "Air conditioner",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&q=80",
    quote: "Five appliances, four brands — all in one place now. I don't keep a drawer of warranty cards any more.",
  },
];

export function TestimonialsSection() {
  if (!USING_REAL_TESTIMONIALS && process.env.NODE_ENV === "production") return null;

  return (
    <section
      id="testimonials"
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
            TESTIMONIALS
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
            Real homes. Fewer headaches.
          </motion.h2>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-12">
          {testimonials.map((t, i) => (
            <motion.figure
              key={t.name}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.07, duration: 0.45, ease: "easeOut" }}
              className="flex flex-col justify-between p-6 md:p-8"
              style={{ background: "#FFFFFF", border: "1px solid #EDE9FE", borderRadius: 20, margin: 0 }}
            >
              <div>
                <div className="flex gap-1 mb-5" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} size={14} fill="#D97706" stroke="#D97706" />
                  ))}
                </div>
                <blockquote style={{ fontSize: "clamp(15px, 1.6vw, 18px)", lineHeight: 1.5, color: "#1E1B4B", margin: 0 }}>
                  “{t.quote}”
                </blockquote>
              </div>

              <figcaption className="flex items-center gap-4 mt-8 pt-6" style={{ borderTop: "1px dashed #DDD6FE" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={t.photo}
                  alt={t.name}
                  width={52}
                  height={52}
                  loading="lazy"
                  style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover", border: "2px solid #FCE7F3" }}
                />
                <div className="flex-1">
                  <p style={{ fontSize: "14px", fontWeight: 500, color: "#1E1B4B", margin: 0 }}>{t.name}</p>
                  <p style={{ fontSize: "12px", color: "#5B5B7E", margin: "2px 0 0" }}>{t.role}</p>
                </div>
                <span
                  style={{
                    fontSize: "10px", letterSpacing: "0.08em", color: "#4F46E5",
                    background: "#EEF2FF", borderRadius: 999, padding: "5px 10px",
                  }}
                >
                  {t.appliance.toUpperCase()}
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </div>

      </div>
    </section>
  );
}
