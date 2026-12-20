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

const sections = [
  { title: "1. Acceptance of Terms",
    body: `By accessing or using the Scana platform (the "Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not use the Service. These Terms apply to all visitors, users, and businesses that access or use the Service.` },
  { title: "2. Description of Service",
    body: `Scana provides a smart appliance support platform that enables brands to deploy QR-code-based product experiences including warranty registration, claim processing, manual distribution, AI chat support, and spare parts ordering. The Service is offered to business customers ("Brands") and their end consumers ("End Users").` },
  { title: "3. Account Registration",
    body: `To use certain features of the Service, you must register for an account. You agree to provide accurate, current, and complete information during registration and to update such information to keep it accurate. You are responsible for safeguarding your password and for all activities that occur under your account. You must notify us immediately of any unauthorized use of your account.` },
  { title: "4. Use of the Service",
    body: `You agree to use the Service only for lawful purposes and in accordance with these Terms. You agree not to: (a) use the Service in any way that violates applicable laws or regulations; (b) transmit unsolicited commercial communications; (c) impersonate or attempt to impersonate Scana, an employee, another user, or any other person; (d) engage in any conduct that restricts or inhibits anyone's use or enjoyment of the Service.` },
  { title: "5. Intellectual Property",
    body: `The Service and its original content, features, and functionality are and will remain the exclusive property of Scana and its licensors. Content that you submit to the platform remains your property; by submitting it, you grant Scana a worldwide, non-exclusive, royalty-free license to use, reproduce, and display it solely for operating and improving the Service.` },
  { title: "6. Subscription Plans and Payment",
    body: `Business accounts are billed on a monthly or annual basis depending on the selected plan. All fees are stated in USD and are exclusive of taxes. Payments are processed through Stripe. Subscription fees are non-refundable except as required by applicable law or as described in our refund policy.` },
  { title: "7. Plan Activation",
    body: `Access to the Scana platform is granted upon selection of a paid subscription plan. Your subscription begins immediately upon payment. We reserve the right to modify plan features and pricing at any time, with advance notice provided to existing subscribers.` },
  { title: "8. Termination",
    body: `We may terminate or suspend your account and access to the Service immediately, without prior notice or liability, for any reason, including if you breach these Terms. If you wish to terminate your account, you may do so through Settings → Billing. All provisions which by their nature should survive termination shall survive.` },
  { title: "9. Disclaimer of Warranties",
    body: `The Service is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind. Scana does not warrant that the Service will be uninterrupted, error-free, or completely secure.` },
  { title: "10. Limitation of Liability",
    body: `To the maximum extent permitted by applicable law, Scana shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of profits, data, use, goodwill, or other intangible losses resulting from your use of the Service.` },
  { title: "11. Governing Law",
    body: `These Terms shall be governed by the laws of the State of California, USA. Any disputes shall be subject to the exclusive jurisdiction of the courts located in San Francisco County, California.` },
  { title: "12. Changes to Terms",
    body: `We reserve the right to modify these Terms at any time. We will provide notice of significant changes by posting the new Terms on this page. Your continued use of the Service after any changes constitutes your acceptance of the new Terms.` },
  { title: "13. Contact Us",
    body: `If you have any questions about these Terms, please contact us at legal@scana.in.` },
];

export default function TermsPage() {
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
            Terms of Service
          </motion.h1>
          <div>
            <p style={{ fontSize: "10px", color: MU, letterSpacing: "0.08em", marginBottom: "16px" }}>
              LAST UPDATED: MAY 23, 2026
            </p>
            <p style={{ fontSize: "14px", color: MU, lineHeight: 1.6, maxWidth: "38ch" }}>
              Please read these terms carefully before using the Scana platform.
            </p>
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
          {([
            { href: "/privacy", label: "PRIVACY POLICY" },
            { href: "/faq",     label: "FAQ" },
          ] as const).map(({ href, label }) => (
            <Link key={href} href={href}
              style={{ fontSize: "12px", color: MU, borderBottom: `1px solid ${DV}`, letterSpacing: "0.06em", transition: "color 0.2s, border-color 0.2s" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = CR; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CR; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = MU; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV; }}
            >
              {label}
            </Link>
          ))}
          <a href="mailto:legal@scana.in"
            style={{ fontSize: "12px", color: MU, borderBottom: `1px solid ${DV}`, letterSpacing: "0.06em", transition: "color 0.2s, border-color 0.2s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = CR; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CR; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = MU; (e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DV; }}
          >
            LEGAL@SCANA.IN
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
}
