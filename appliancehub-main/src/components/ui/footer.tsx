"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { ScanaLogo, ScanaMascot } from "@/components/ui/scana-mascot";

function TwitterIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2H21.5l-7.5 8.57L23 22h-6.844l-5.36-6.99L4.5 22H1.24l8.06-9.21L1 2h7.02l4.85 6.41L18.244 2Zm-1.2 18h1.9L7.05 4H5.05l11.994 16Z" />
    </svg>
  );
}

function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

const socials = [
  { label: "TWITTER",  href: "https://twitter.com",     Icon: TwitterIcon },
  { label: "EMAIL",    href: "mailto:support@scana.in", Icon: Mail },
  { label: "INSTAGRAM",href: "https://instagram.com",   Icon: InstagramIcon },
];

const services = [
  { label: "Warranty Registration", href: "/register?action=warranty" },
  { label: "AI Chatbot Support",    href: "/register?action=chat" },
  { label: "Manuals & FAQs",        href: "/faq" },
  { label: "Spare Parts Ordering",  href: "/register?action=parts" },
  { label: "Service Booking",       href: "/register?action=booking" },
];

const quickLinks = [
  { label: "Home",           href: "/" },
  { label: "Pricing",        href: "/pricing" },
  { label: "FAQ",            href: "/faq" },
  { label: "Terms",          href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

const linkStyle: React.CSSProperties = {
  fontSize: "14px",
  color: "#5B5B7E",
  textDecoration: "none",
  fontFamily: "var(--font-sans)",
  transition: "color 0.2s ease",
};

export function Footer() {
  const hoverOn  = (e: React.MouseEvent) => ((e.currentTarget as HTMLElement).style.color = "#1E1B4B");
  const hoverOff = (e: React.MouseEvent) => ((e.currentTarget as HTMLElement).style.color = "#5B5B7E");

  return (
    <footer
      id="footer"
      style={{
        background: "var(--sec-footer)",
        fontFamily: "var(--font-sans)",
        borderTop: "1px dashed #DDD6FE",
      }}
    >
      <div className="w-full px-6 md:px-10 pt-16 pb-8">

        {/* Top — wordmark + socials */}
        <div
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 pb-12"
          style={{ borderBottom: "1px dashed #DDD6FE" }}
        >
          <Link
            href="/"
            style={{ textDecoration: "none" }}
          >
            <ScanaLogo size={34} textSize={22} animated />
          </Link>
          <div className="flex items-center gap-8">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="flex items-center gap-2 transition-opacity duration-200 hover:opacity-60"
                style={{ color: "#5B5B7E", textDecoration: "none" }}
              >
                <Icon size={14} />
                <span style={{ fontSize: "10px", letterSpacing: "0.08em" }}>{label}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Middle — 4-column links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 py-12"
          style={{ borderBottom: "1px dashed #DDD6FE" }}>

          {/* About */}
          <div>
            <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "16px" }}>
              ABOUT
            </p>
            <p style={{ fontSize: "14px", color: "#5B5B7E", lineHeight: 1.6, margin: 0 }}>
              Scana turns every appliance into a one-tap support experience — warranty, manuals, and AI help, all from a single QR scan.
            </p>
          </div>

          {/* Services */}
          <div>
            <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "16px" }}>
              SERVICES
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px" }}>
              {services.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} style={linkStyle} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "16px" }}>
              CONTACT
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "12px" }}>
              <li className="flex items-start gap-2.5">
                <MapPin size={13} style={{ color: "#5B5B7E", marginTop: "2px", flexShrink: 0 }} />
                <span style={{ fontSize: "14px", color: "#5B5B7E", lineHeight: 1.5 }}>
                  123 Market Street, Suite 400<br />San Francisco, CA 94103
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={13} style={{ color: "#5B5B7E" }} />
                <a href="tel:+18005551234" style={{ ...linkStyle }} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                  +1 (800) 555-1234
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={13} style={{ color: "#5B5B7E" }} />
                <a href="mailto:support@scana.in" style={{ ...linkStyle }} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                  support@scana.in
                </a>
              </li>
            </ul>
          </div>

          {/* Quick links */}
          <div>
            <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "16px" }}>
              QUICK LINKS
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px" }}>
              {quickLinks.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} style={linkStyle} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6">
          <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.08em" }}>
            © {new Date().getFullYear()} SCANA — ALL RIGHTS RESERVED
          </p>
          <div className="flex items-center gap-6">
            {[{ label: "TERMS", href: "/terms" }, { label: "PRIVACY", href: "/privacy" }, { label: "FAQ", href: "/faq" }].map(({ label, href }) => (
              <Link
                key={label}
                href={href}
                style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.08em", textDecoration: "none" }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#1E1B4B")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#5B5B7E")}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

      </div>
    </footer>
  );
}
