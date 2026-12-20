"use client";

import { ServicePageLayout } from "@/components/ui/service-page-layout";
import {
  ShieldCheck, QrCode, Clock, FileText, Bell, Lock, MessageCircle, BookOpen, Package, CalendarClock,
} from "lucide-react";

export default function WarrantyRegistrationPage() {
  return (
    <ServicePageLayout
      accent="#4F46E5"
      accentLight="#EEF2FF"
      badge="Warranty Registration"
      heading="Register Every Appliance in Under 60 Seconds"
      subheading="No paper cards, no phone queues. Customers scan a QR code and their appliance is instantly registered — serial number, purchase date, and coverage details captured automatically."
      heroImage="https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=900&q=80"
      bullets={[
        "Works on any smartphone — no app download needed",
        "Auto-fills model number and purchase date from QR",
        "Instant confirmation email sent to customer",
        "Centralised warranty dashboard for brands",
      ]}
      features={[
        {
          icon: QrCode,
          color: "#4F46E5",
          title: "One-Scan Registration",
          description: "A single QR code scan captures product model, serial number, and retailer info automatically. Zero manual entry for the customer.",
        },
        {
          icon: ShieldCheck,
          color: "#10B981",
          title: "Automated Coverage Matching",
          description: "Our system instantly matches the product SKU to the correct warranty tier, coverage period, and terms — no configuration required per unit.",
        },
        {
          icon: Clock,
          color: "#F59E0B",
          title: "Expiry Reminders",
          description: "Customers receive automated reminders at 90 days, 30 days, and 7 days before their warranty expires, reducing support call volume.",
        },
        {
          icon: FileText,
          color: "#6366F1",
          title: "Digital Warranty Certificate",
          description: "Every registered appliance gets a downloadable, legally-valid digital warranty certificate stored securely in the customer's account.",
        },
        {
          icon: Bell,
          color: "#EF4444",
          title: "Recall & Safety Alerts",
          description: "If a registered product is recalled, all affected customers are notified immediately by email and in-app push notification.",
        },
        {
          icon: Lock,
          color: "#8B5CF6",
          title: "Fraud Prevention",
          description: "Each QR code is cryptographically unique and can only be registered once, eliminating duplicate or fraudulent warranty registrations.",
        },
      ]}
      steps={[
        {
          number: "01",
          title: "Customer scans the QR sticker",
          description: "A unique QR code is printed on your product or packaging. The customer scans it with their phone camera — no app download required.",
        },
        {
          number: "02",
          title: "Details are auto-filled and confirmed",
          description: "Model number, serial number, and retailer are pre-populated from the QR payload. The customer simply adds their email and confirms.",
        },
        {
          number: "03",
          title: "Registration is stored and certificate sent",
          description: "A digital warranty certificate is emailed instantly. The registration is also visible in your Scana business dashboard in real time.",
        },
      ]}
      ctaHeading="Ready to eliminate paper warranty cards?"
      ctaBody="Join 120+ brands that have moved their warranty registration online with Scana. Setup takes less than one day."
      ctaLabel="Get started"
      ctaHref="/register?plan=starter"
      related={[
        { label: "AI Chatbot Support", href: "/services/ai-chatbot", icon: MessageCircle, color: "#10B981" },
        { label: "Manuals & FAQs",     href: "/services/manuals-faqs", icon: BookOpen, color: "#F59E0B" },
        { label: "Spare Parts",         href: "/services/spare-parts", icon: Package, color: "#EF4444" },
        { label: "Service Booking",     href: "/services/service-booking", icon: CalendarClock, color: "#8B5CF6" },
      ]}
    />
  );
}
