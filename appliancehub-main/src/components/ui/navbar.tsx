"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { ScanaLogo, ScanaMascot } from "@/components/ui/scana-mascot";

const NAV_ITEMS = [
  { label: "INTRO",    href: "/#hero" },
  { label: "FEATURES", href: "/#features" },
  { label: "SERVICES", href: "/#services" },
  { label: "WHY US",   href: "/#why-us" },
  { label: "CONTACT",  href: "/#footer" },
];

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function Navbar() {
  const router   = useRouter();
  const pathname = usePathname();
  const isHome   = pathname === "/";

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled,   setScrolled]   = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const handleNav = (href: string) => {
    setMobileOpen(false);
    const [path, hash] = href.split("#");
    if (hash && (isHome || path === "/")) {
      scrollToId(hash);
    } else {
      router.push(href);
    }
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-colors duration-300"
      style={{
        backgroundColor: scrolled ? "#F7F5FF" : "transparent",
        borderBottom: `1px dashed #DDD6FE`,
        fontFamily: "var(--font-sans)",
      }}
    >
      <div className="w-full px-6 md:px-10 h-14 flex items-center justify-between">

        {/* Wordmark */}
        <Link
          href="/"
          className="text-sm font-medium tracking-tight"
          style={{ textDecoration: "none" }}
        >
          <ScanaLogo size={34} textSize={21} animated />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              onClick={() => handleNav(item.href)}
              className="cursor-pointer transition-opacity duration-200 hover:opacity-60"
              style={{
                fontSize: "12px",
                fontWeight: 400,
                color: "#1E1B4B",
                background: "none",
                border: "none",
                padding: 0,
                fontFamily: "var(--font-sans)",
                letterSpacing: "0.06em",
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={() => router.push("/login")}
            className="cursor-pointer transition-opacity duration-200 hover:opacity-60"
            style={{
              background: "none",
              border: "none",
              color: "#1E1B4B",
              fontSize: "12px",
              fontWeight: 400,
              fontFamily: "var(--font-sans)",
              letterSpacing: "0.06em",
              padding: 0,
            }}
          >
            SIGN IN
          </button>
          <button
            onClick={() => router.push("/register")}
            className="cursor-pointer transition-colors duration-300"
            style={{
              background: "none",
              border: "1px solid #1E1B4B",
              borderRadius: "22.5px",
              color: "#1E1B4B",
              fontSize: "12px",
              fontWeight: 400,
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
            GET STARTED
          </button>
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden cursor-pointer"
          onClick={() => setMobileOpen(v => !v)}
          style={{ background: "none", border: "none", color: "#1E1B4B", padding: 0 }}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile panel */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="md:hidden overflow-hidden"
            style={{ backgroundColor: "#F7F5FF", borderBottom: "1px dashed #DDD6FE" }}
          >
            <div className="px-6 py-8 flex flex-col gap-6">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => handleNav(item.href)}
                  className="text-left cursor-pointer"
                  style={{
                    background: "none", border: "none",
                    color: "#1E1B4B", fontSize: "14px",
                    fontFamily: "var(--font-sans)", letterSpacing: "0.06em",
                    padding: 0,
                  }}
                >
                  {item.label}
                </button>
              ))}
              <div
                className="pt-4 flex flex-col gap-3"
                style={{ borderTop: "1px dashed #DDD6FE" }}
              >
                <button
                  onClick={() => { setMobileOpen(false); router.push("/register"); }}
                  style={{
                    background: "var(--scana-gradient)", border: "none",
                    borderRadius: "36px", color: "#FFFFFF", fontWeight: 600,
                    fontSize: "14px", fontFamily: "var(--font-sans)",
                    letterSpacing: "0.06em", padding: "14px 24px",
                    cursor: "pointer",
                  }}
                >
                  GET STARTED
                </button>
                <button
                  onClick={() => { setMobileOpen(false); router.push("/login"); }}
                  style={{
                    background: "none",
                    border: "1px solid #1E1B4B",
                    borderRadius: "22.5px", color: "#1E1B4B",
                    fontSize: "14px", fontFamily: "var(--font-sans)",
                    letterSpacing: "0.06em", padding: "7.5px 24px",
                    cursor: "pointer",
                  }}
                >
                  SIGN IN
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
