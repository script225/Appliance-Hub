"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QrCode, MessageCircle } from "lucide-react";
import { HandWrittenTitle } from "@/components/ui/hand-writing-text";
import { Navbar } from "@/components/ui/navbar";
import { HeroSection } from "@/components/ui/dynamic-hero";
import { VideoScrollHero } from "@/components/ui/video-scroll-hero";
import { FeaturesSection } from "@/components/ui/features-section";
import { ServicesSection } from "@/components/ui/services-section";
import { HowItWorks } from "@/components/ui/how-it-works";
import { CTASection } from "@/components/ui/cta-section";
import { Footer } from "@/components/ui/footer";
import InfiniteGallery from "@/components/ui/3d-gallery-photography";
import { ParticleWaveSection } from "@/components/ui/particle-wave-section";
import { useRouter } from "next/navigation";
import { ScanaMascot } from "@/components/ui/scana-mascot";
import { CoverageSection } from "@/components/ui/coverage-section";
import { WhyChooseUs } from "@/components/ui/why-choose-us";
import { TestimonialsSection } from "@/components/ui/testimonials-section";

function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function Home() {
  const router = useRouter();
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setShowIntro(false), 2800);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{ backgroundColor: "#F7F5FF", fontFamily: "var(--font-sans)" }}>
      <AnimatePresence mode="wait">

        {/* ─── INTRO ─── */}
        {showIntro && (
          <motion.div
            key="intro"
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "var(--sec-hero)" }}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
          >
            <motion.div
              className="absolute"
              style={{ top: "calc(50% - 230px)" }}
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 12 }}
            >
              <ScanaMascot size={110} animated />
            </motion.div>
            <HandWrittenTitle
              title="Scana"
              subtitle="Smart Appliance Support Powered by AI"
            />
          </motion.div>
        )}

        {/* ─── MAIN ─── */}
        {!showIntro && (
          <motion.div
            key="main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            {/* ── NAVBAR (shared component with Services dropdown) ── */}
            <Navbar />

            {/* ── HERO ── */}
            <section id="product">
              <HeroSection
                heading="Smart Appliance Support Starts Here"
                tagline="Register warranty, file claims, download manuals — scan any QR code and every service is one tap away."
                imageUrl="https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=900&q=80"
                onGetStarted={() => router.push("/register")}
                onWatchDemo={() => scrollTo("demo-video")}
              />
            </section>

            {/* ── QUICK ACTIONS ── */}
            <section
              id="get-started"
              className="py-24 px-6 md:px-10"
              style={{ backgroundColor: "#F7F5FF", borderBottom: "1px dashed #DDD6FE" }}
            >
              <div className="w-full">
                <motion.p
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "20px", fontFamily: "var(--font-sans)" }}
                >
                  GET STARTED
                </motion.p>
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-10">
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
                      maxWidth: "14ch",
                      margin: 0,
                      fontFamily: "var(--font-sans)",
                    }}
                  >
                    Two ways in.
                  </motion.h2>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.12, duration: 0.5 }}
                    className="flex flex-col sm:flex-row gap-4"
                  >
                    <button
                      onClick={() => router.push("/identify")}
                      className="inline-flex items-center justify-center gap-2.5 cursor-pointer"
                      style={{
                        background: "var(--scana-gradient)",
                        border: "none",
                        borderRadius: "36px",
                        color: "#FFFFFF", fontWeight: 600,
                        fontSize: "14px",
                        fontFamily: "var(--font-sans)",
                        letterSpacing: "0.04em",
                        padding: "14px 24px",
                      }}
                    >
                      <QrCode size={14} strokeWidth={1.2} />
                      SCAN QR CODE
                    </button>

                    <button
                      onClick={() => router.push("/register?action=chat")}
                      className="inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors duration-300"
                      style={{
                        background: "none",
                        border: "1px solid #1E1B4B",
                        borderRadius: "22.5px",
                        color: "#1E1B4B",
                        fontSize: "12px",
                        fontFamily: "var(--font-sans)",
                        letterSpacing: "0.06em",
                        padding: "7.5px 18px",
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
                      <MessageCircle size={12} strokeWidth={1.2} />
                      TALK TO AI
                    </button>
                  </motion.div>
                </div>

                <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.08em", marginTop: "24px", fontFamily: "var(--font-sans)" }}>
                  — NO ACCOUNT NEEDED &nbsp;&nbsp; — EVERY MAJOR BRAND &nbsp;&nbsp; — FREE TO USE
                </p>
              </div>
            </section>

            {/* ── WHAT YOU GET / PROBLEMS SOLVED ── */}
            <CoverageSection />

            {/* ── VIDEO SCROLL ── */}
            <div id="demo-video">
              <VideoScrollHero
                videoSrc="/demo.mp4"
                title="From scan to resolved — in seconds."
                subtitle="Watch how a customer scans a QR code and gets their warranty claim filed by AI without a single human agent."
                startScale={0.28}
              />
            </div>

            {/* ── PARTICLE WAVE ── */}
            <ParticleWaveSection />

            {/* ── FEATURES BENTO ── */}
            <section id="features">
              <FeaturesSection />
            </section>

            {/* ── SERVICES ── */}
            <ServicesSection />

            {/* ── WHY CHOOSE US ── */}
            <WhyChooseUs />

            {/* ── 3D APPLIANCE GALLERY ── */}
            <section
              id="gallery"
              className="relative overflow-hidden"
              style={{ backgroundColor: "#F7F5FF" }}
            >
              {/* Section label */}
              <div className="absolute top-10 left-6 md:left-10 z-10 pointer-events-none">
                <p
                  style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", fontFamily: "var(--font-sans)", marginBottom: "12px" }}
                >
                  EVERY APPLIANCE
                </p>
                <h2
                  style={{
                    fontSize: "clamp(28px, 4vw, 41px)",
                    fontWeight: 500,
                    lineHeight: 1.00,
                    color: "#1E1B4B",
                    fontFamily: "var(--font-sans)",
                    letterSpacing: "normal",
                    margin: 0,
                  }}
                >
                  Every appliance,<br />covered.
                </h2>
              </div>

              <InfiniteGallery
                images={[
                  { src: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80", alt: "Modern kitchen appliances" },
                  { src: "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&q=80", alt: "Washing machine" },
                  { src: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=800&q=80", alt: "Refrigerator" },
                  { src: "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?w=800&q=80", alt: "Dishwasher" },
                  { src: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", alt: "Smart home device" },
                  { src: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800&q=80", alt: "Home appliance repair" },
                  { src: "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=800&q=80", alt: "Air conditioner" },
                  { src: "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&q=80", alt: "Laundry appliances" },
                  { src: "https://images.unsplash.com/photo-1556909172-54557c7e4fb7?w=800&q=80", alt: "Kitchen setup" },
                  { src: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=800&q=80", alt: "Smart appliance control" },
                ]}
                speed={1.2}
                visibleCount={12}
                className="h-screen w-full"
              />

              {/* Bottom hint */}
              <div className="absolute bottom-8 left-0 right-0 z-10 flex flex-col items-center gap-1 pointer-events-none">
                <p
                  style={{ fontSize: "10px", color: "#DDD6FE", letterSpacing: "0.12em", fontFamily: "var(--font-sans)" }}
                >
                  SCROLL OR ARROW KEYS TO EXPLORE
                </p>
              </div>
            </section>

            {/* ── HOW IT WORKS ── */}
            <section id="how-it-works">
              <HowItWorks />
            </section>

            {/* ── TESTIMONIALS ── */}
            <TestimonialsSection />

            {/* ── PRICING / CTA ── */}
            <section id="pricing">
              <CTASection />
            </section>

            {/* ── SUPPORT ANCHOR ── */}
            <div id="support" />

            {/* ── FOOTER ── */}
            <Footer />

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
