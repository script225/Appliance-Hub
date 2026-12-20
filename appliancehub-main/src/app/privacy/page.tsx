"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";

const C  = "#F7F5FF";
const CR = "#1E1B4B";
const MU = "#5B5B7E";
const DV = "#DDD6FE";
const AC = "#DB2777";
const FN = "'Plus Jakarta Sans', sans-serif";

const BADGES = ["We never sell your data", "GDPR & CCPA compliant", "AES-256 encryption", "30-day deletion guarantee"];

const sections = [
  { title: "1. Information We Collect",
    body: `We collect information you provide directly when you create an account, register an appliance, file a warranty claim, or contact support. This includes your name, email address, phone number, billing information, and any content you submit. We also automatically collect certain technical information when you use our Service, including IP address, browser type, device information, and usage data through cookies and similar technologies.` },
  { title: "2. How We Use Your Information",
    body: `We use the information we collect to: (a) provide, operate, and improve the Service; (b) process warranty registrations and claims on your behalf; (c) send transactional emails such as claim confirmations and support responses; (d) personalise your experience and serve relevant product information; (e) detect, investigate, and prevent fraudulent or illegal activity; (f) comply with legal obligations. We do not use your data for targeted advertising.` },
  { title: "3. Sharing of Information",
    body: `We share your personal data only in the following circumstances: (a) with the Brand whose appliance you registered, solely to fulfil your warranty or support request; (b) with trusted service providers who process data on our behalf under strict data processing agreements; (c) when required by law, court order, or governmental authority; (d) in connection with a merger or acquisition, provided the acquiring party agrees to honour this Privacy Policy.` },
  { title: "4. Cookies and Tracking Technologies",
    body: `We use first-party cookies to keep you logged in and remember your preferences. We use third-party analytics cookies (e.g., Plausible Analytics) to understand aggregate usage patterns. We do not use advertising or cross-site tracking cookies. You can disable cookies in your browser settings, but some parts of the Service may not function correctly as a result.` },
  { title: "5. Data Retention",
    body: `We retain your personal data for as long as your account is active or as needed to provide the Service. Warranty registration data is retained for the duration of the warranty period plus 2 years. After account deletion, we delete or anonymise personal data within 30 days, except where we are required to retain it by law.` },
  { title: "6. Data Security",
    body: `We implement industry-standard security measures including AES-256 encryption at rest, TLS 1.3 in transit, multi-factor authentication, and regular penetration testing. While we strive to protect your information, no security system is impenetrable. We will notify affected users and relevant authorities of any data breach in accordance with applicable law.` },
  { title: "7. Your Rights (GDPR / CCPA)",
    body: `Depending on your location, you may have the right to: access a copy of your personal data; correct inaccurate data; delete your data; restrict or object to our processing; receive your data in a portable format; opt out of the sale of personal data (we do not sell data). To exercise these rights, email privacy@scana.in. We will respond within 30 days.` },
  { title: "8. Children's Privacy",
    body: `The Service is not directed to children under the age of 16. We do not knowingly collect personal information from children. If we become aware that a child under 16 has provided us with personal information, we will take steps to delete such information promptly.` },
  { title: "9. Changes to This Policy",
    body: `We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page and updating the "Last updated" date. Your continued use of the Service after any changes constitutes your acceptance of the new Privacy Policy.` },
  { title: "10. Contact Us",
    body: `If you have any questions about this Privacy Policy or our data practices, please contact us at privacy@scana.in or write to: Scana Ltd, Legal Department, 123 Innovation Street, San Francisco, CA 94105, USA.` },
];

export default function PrivacyPage() {
  return (
    <div style={{ backgroundColor: C, minHeight: "100vh", fontFamily: FN }}>
      <Navbar />

      {/* Header */}
      <section className="px-6 md:px-10 pt-36 pb-16" style={{ borderBottom: `1px dashed ${DV}` }}>
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          style={{ fontSize: "10px", color: MU, letterSpacing: "0.12em", marginBottom: "20px" }}
        >
          LEGAL
        </motion.p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.5, ease: "easeOut" }}
            style={{ fontSize: "clamp(32px, 5vw, 51px)", fontWeight: 500, lineHeight: 0.92,
              color: CR, maxWidth: "12ch", margin: 0 }}
          >
            Privacy Policy
          </motion.h1>
          <div>
            <p style={{ fontSize: "10px", color: MU, letterSpacing: "0.08em", marginBottom: "16px" }}>
              LAST UPDATED: MAY 23, 2026
            </p>
            {/* Trust badges */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {BADGES.map((b) => (
                <span key={b} style={{
                  fontSize: "10px", color: AC, border: `1px solid ${DV}`,
                  borderRadius: "36px", padding: "4px 12px", letterSpacing: "0.04em",
                }}>
                  — {b}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="px-6 md:px-10 py-16 max-w-3xl">
        <div style={{ borderTop: `1px dashed ${DV}` }}>
          {sections.map(({ title, body }, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.03, duration: 0.35 }}
              style={{ padding: "28px 0", borderBottom: `1px dashed ${DV}` }}
            >
              <p style={{ fontSize: "11px", color: AC, letterSpacing: "0.10em", marginBottom: "10px" }}>
                {title.toUpperCase()}
              </p>
              <p style={{ fontSize: "14px", color: MU, lineHeight: 1.75, margin: 0 }}>{body}</p>
            </motion.div>
          ))}
        </div>

        {/* Footer links */}
        <div style={{ paddingTop: "32px", display: "flex", flexWrap: "wrap", gap: "24px" }}>
          <Link href="/terms" style={{ fontSize: "12px", color: MU, borderBottom: `1px solid ${DV}`, letterSpacing: "0.06em",
            transition: "color 0.2s, border-color 0.2s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = CR; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CR; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = MU; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV; }}
          >
            TERMS OF SERVICE
          </Link>
          <Link href="/faq" style={{ fontSize: "12px", color: MU, borderBottom: `1px solid ${DV}`, letterSpacing: "0.06em",
            transition: "color 0.2s, border-color 0.2s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = CR; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CR; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = MU; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV; }}
          >
            FAQ
          </Link>
          <a href="mailto:privacy@scana.in" style={{ fontSize: "12px", color: MU, borderBottom: `1px solid ${DV}`, letterSpacing: "0.06em",
            transition: "color 0.2s, border-color 0.2s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = CR; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CR; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = MU; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV; }}
          >
            PRIVACY@SCANA.IN
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
}
