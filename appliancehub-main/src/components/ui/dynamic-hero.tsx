"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { ScanaMascot } from "@/components/ui/scana-mascot";

export type HeroSectionProps = {
  heading:      string;
  tagline:      string;
  imageUrl:     string;
  onGetStarted?: () => void;
  onWatchDemo?:  () => void;
};

export function HeroSection({ heading, tagline, imageUrl, onGetStarted, onWatchDemo }: HeroSectionProps) {
  const router = useRouter();

  return (
    <section
      id="hero"
      className="relative overflow-hidden"
      style={{
        background: "var(--sec-hero)",
        minHeight: "100vh",
        fontFamily: "var(--font-sans)",
      }}
    >
      {/* Full-bleed hero image — bottom half */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{ height: "62vh", overflow: "hidden" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt=""
          className="w-full h-full object-cover"
          style={{ objectPosition: "center 30%" }}
        />
        {/* Dark vignette so text reads over image */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, #F7F5FF 0%, rgba(247,245,255,0.5) 40%, rgba(247,245,255,0.1) 100%)",
          }}
        />
      </div>

      {/* Top content — headline + body */}
      <div className="relative z-10 w-full px-6 md:px-10 pt-28 pb-0 flex flex-col md:flex-row md:items-start gap-8 md:gap-0">

        {/* LEFT — giant display headline */}
        <motion.div
          className="flex-1"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <h1
            style={{
              fontSize: "clamp(36px, 6vw, 51px)",
              fontWeight: 700,
              lineHeight: 1.0,
              color: "#1E1B4B",
              letterSpacing: "normal",
              maxWidth: "12ch",
              margin: 0,
            }}
          >
            {heading}
          </h1>

          {/* Mascot + greeting */}
          <motion.div
            className="mt-8 flex items-center gap-4"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, type: "spring", stiffness: 180, damping: 14 }}
          >
            <ScanaMascot size={96} animated />
            <div
              style={{
                background: "#FFFFFF",
                border: "1px solid #DDD6FE",
                borderRadius: "18px 18px 18px 4px",
                padding: "10px 16px",
                boxShadow: "0 8px 24px rgba(99,102,241,0.15)",
                color: "#1E1B4B",
                fontSize: "14px",
                lineHeight: 1.45,
                maxWidth: "240px",
              }}
            >
              <strong>Hey, I&apos;m Scana! 👋</strong>
              <br />
              <span style={{ color: "#5B5B7E" }}>Scan any appliance QR and I&apos;ll handle the rest.</span>
            </div>
          </motion.div>
        </motion.div>

        {/* RIGHT — body copy + CTAs */}
        <motion.div
          className="md:w-80 lg:w-96 md:pt-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.6 }}
        >
          <p
            style={{
              fontSize: "14px",
              lineHeight: 1.6,
              color: "#1E1B4B",
              opacity: 0.72,
              marginBottom: "28px",
            }}
          >
            {tagline}
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Filled pill — primary */}
            <button
              onClick={onGetStarted ?? (() => router.push("/register"))}
              className="scana-btn"
              style={{
                border: "none",
                borderRadius: "36px",
                fontWeight: 600,
                fontSize: "14px",
                fontFamily: "var(--font-sans)",
                letterSpacing: "0.04em",
                padding: "14px 24px",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "opacity 0.2s ease",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.75")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
            >
              GET STARTED
            </button>

            {/* Ghost pill — secondary */}
            <button
              onClick={onWatchDemo}
              style={{
                background: "none",
                border: "1px solid #1E1B4B",
                borderRadius: "22.5px",
                color: "#1E1B4B",
                fontSize: "12px",
                fontFamily: "var(--font-sans)",
                letterSpacing: "0.06em",
                padding: "7.5px 18px",
                cursor: "pointer",
                transition: "border-color 0.3s ease, color 0.3s ease",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = "#DB2777";
                (e.currentTarget as HTMLButtonElement).style.color = "#DB2777";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = "#1E1B4B";
                (e.currentTarget as HTMLButtonElement).style.color = "#1E1B4B";
              }}
            >
              WATCH DEMO
            </button>
          </div>

          {/* Trust micro-line */}
          <p
            style={{
              fontSize: "10px",
              color: "#5B5B7E",
              marginTop: "20px",
              letterSpacing: "0.08em",
              fontFamily: "var(--font-sans)",
            }}
          >
            120+ BRANDS · LIVE IN UNDER A DAY · NO CONTRACTS
          </p>
        </motion.div>
      </div>

      {/* Scroll prompt — bottom centre */}
      <motion.div
        className="absolute bottom-8 left-0 right-0 flex flex-col items-center gap-1 z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
      >
        <span
          style={{
            fontSize: "10px",
            color: "#1E1B4B",
            letterSpacing: "0.12em",
            fontFamily: "var(--font-sans)",
          }}
        >
          SCROLL TO CONTINUE
        </span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
          <path d="M1 1l5 5 5-5" stroke="#1E1B4B" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
      </motion.div>
    </section>
  );
}
