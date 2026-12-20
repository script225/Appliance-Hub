"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ScanaLogo, ScanaMascot } from "@/components/ui/scana-mascot";

interface VideoScrollHeroProps {
  videoSrc?:         string;
  enableAnimations?: boolean;
  className?:        string;
  startScale?:       number;
  title?:            string;
  subtitle?:         string;
}

export function VideoScrollHero({
  videoSrc = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  enableAnimations = true,
  className = "",
  startScale = 0.28,
  title = "From scan to resolved — in seconds.",
  subtitle = "Watch how a customer scans a QR code and gets their warranty claim filed by AI without a single human agent.",
}: VideoScrollHeroProps) {
  const sentinelRef        = useRef<HTMLDivElement>(null);
  const videoWrapRef       = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate      = enableAnimations && !shouldReduceMotion;

  /* progress: 0 = section starts, 1 = section ends */
  const [progress, setProgress] = useState(0);
  /* phase: "before" | "fixed" | "after" */
  const [phase, setPhase]       = useState<"before" | "fixed" | "after">("before");

  const onScroll = useCallback(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const rect   = el.getBoundingClientRect();
    const total  = el.offsetHeight - window.innerHeight; // scrollable travel
    const scrolled = -rect.top; // how far we've scrolled into the sentinel

    if (scrolled <= 0) {
      setPhase("before");
      setProgress(0);
    } else if (scrolled >= total) {
      setPhase("after");
      setProgress(1);
    } else {
      setPhase("fixed");
      setProgress(Math.min(1, Math.max(0, scrolled / total)));
    }
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [onScroll]);

  /* Derived animation values from raw progress */
  const scale        = shouldAnimate ? startScale + (1 - startScale) * progress : 1;
  const radius       = Math.round(16 * (1 - progress));
  const overlayAlpha = Math.max(0, 1 - progress / 0.6);
  const badgeAlpha   = Math.max(0, (progress - 0.75) / 0.25);

  /* What position mode the fixed layer uses */
  const posStyle: React.CSSProperties =
    phase === "fixed"
      ? { position: "fixed",    top: 0,    left: 0 }
      : phase === "after"
      ? { position: "absolute", bottom: 0, left: 0 }
      : { position: "absolute", top: 0,    left: 0 };

  return (
    <div
      className={`relative ${className}`}
      style={{ backgroundColor: "#F7F5FF", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* ── Section header ── */}
      <div
        className="px-6 md:px-10 pt-24 pb-16"
        style={{ borderBottom: "1px dashed #DDD6FE", position: "relative", zIndex: 2 }}
      >
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "20px" }}
        >
          LIVE DEMO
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
              maxWidth: "20ch",
              margin: 0,
            }}
          >
            {title}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.12, duration: 0.5 }}
            style={{ fontSize: "14px", lineHeight: 1.6, color: "#5B5B7E", maxWidth: "40ch", margin: 0 }}
          >
            {subtitle}
          </motion.p>
        </div>
      </div>

      {/*
        ── Sentinel div ──
        Height = how long the fixed video stays on screen.
        The video is position:fixed while scrolling through here,
        so NO gap and NO video flying away.
      */}
      <div
        ref={sentinelRef}
        style={{ position: "relative", height: "220vh", backgroundColor: "#F7F5FF" }}
      >
        {/* Fixed video layer — sits on top, pinned to viewport */}
        <div
          ref={videoWrapRef}
          style={{
            ...posStyle,
            width:     "100vw",
            height:    "100vh",
            zIndex:    10,
            display:   "flex",
            alignItems:     "center",
            justifyContent: "center",
            background: "var(--sec-hero)",
            overflow: "hidden",
          }}
        >
          {/* Scale wrapper */}
          <div
            style={{
              width:          "100%",
              height:         "100%",
              transform:      `scale(${scale})`,
              transformOrigin:"center center",
              borderRadius:   `${radius}px`,
              overflow:       "hidden",
              transition:     "none",
            }}
          >
            <video
              autoPlay
              loop
              muted
              playsInline
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            >
              <source src={videoSrc} type="video/mp4" />
            </video>

            {/* Overlay text — fades out as video expands */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(160deg, rgba(247,245,255,0.60) 0%, rgba(237,233,254,0.35) 100%)",
                opacity: overlayAlpha,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "16px",
                pointerEvents: "none",
              }}
            >
              <p style={{ fontSize: "10px", color: "#1E1B4B", letterSpacing: "0.20em", opacity: 0.5, margin: 0 }}>
                SCROLL TO EXPAND
              </p>
              <p style={{
                fontSize: "clamp(22px, 3.5vw, 38px)",
                fontWeight: 500,
                color: "#1E1B4B",
                lineHeight: 1.0,
                margin: 0,
                textAlign: "center",
              }}>
                Watch it work
              </p>

              {/* Chat bubble */}
              <div style={{
                marginTop: "8px",
                background: "rgba(247,245,255,0.85)",
                border: "1px solid #DDD6FE",
                borderRadius: "12px",
                padding: "16px 20px",
                maxWidth: "300px",
                width: "90%",
                textAlign: "left",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                  <div style={{
                    width: "24px", height: "24px", borderRadius: "50%",
                    background: "#EDE9FE", border: "1px solid #DDD6FE",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "11px", flexShrink: 0,
                  }}><ScanaMascot size={20} frame={false} /></div>
                  <span style={{ fontSize: "10px", color: "#1E1B4B", letterSpacing: "0.08em" }}>SCANA</span>
                  <span style={{
                    marginLeft: "auto", fontSize: "9px", color: "#DB2777",
                    letterSpacing: "0.06em", border: "1px solid #DB2777",
                    borderRadius: "36px", padding: "1px 7px", flexShrink: 0,
                  }}>● LIVE</span>
                </div>
                <p style={{ fontSize: "13px", color: "#1E1B4B", opacity: 0.70, lineHeight: 1.55, margin: 0 }}>
                  &quot;Your warranty is <strong style={{ opacity: 1 }}>fully active</strong>. Want me to file a claim now?&quot;
                </p>
              </div>
            </div>

            {/* Corner badge — appears when fully expanded */}
            <div style={{
              position: "absolute",
              top: "20px",
              left: "20px",
              background: "#EDE9FE",
              borderRadius: "36px",
              padding: "8px 16px",
              fontSize: "11px",
              color: "#1E1B4B",
              letterSpacing: "0.08em",
              opacity: badgeAlpha,
              pointerEvents: "none",
              border: "1px solid #DDD6FE",
            }}>
              ⚡ SCANA
            </div>
          </div>
        </div>
      </div>

      {/* Bottom divider */}
      <div style={{ borderBottom: "1px dashed #DDD6FE" }} />
    </div>
  );
}
