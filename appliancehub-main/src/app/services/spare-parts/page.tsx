"use client";

import { ServicePageLayout } from "@/components/ui/service-page-layout";
import {
  Package, Cpu, Truck, CheckCircle2, ShieldCheck, BarChart2, ShieldPlus, MessageCircle, BookOpen, CalendarClock,
} from "lucide-react";

export default function SparePartsPage() {
  return (
    <ServicePageLayout
      accent="#EF4444"
      accentLight="#FEF2F2"
      badge="Spare Parts Ordering"
      heading="The Right Part for the Right Model — Ordered in Minutes"
      subheading="Customers scan the QR code, describe the fault, and our AI identifies the exact compatible spare part for their specific appliance model. One click to order from certified suppliers."
      heroImage="https://images.unsplash.com/photo-1518770660439-4636190af475?w=900&q=80"
      bullets={[
        "AI identifies the correct part from the fault description",
        "Verified compatibility with every product model",
        "Integrated with certified supplier networks",
        "Order tracking and delivery notifications built in",
      ]}
      features={[
        {
          icon: Cpu,
          color: "#EF4444",
          title: "AI Part Identification",
          description: "Customers describe the symptom — \"water leaking from base\" — and our AI maps it to the specific valve, seal, or component that needs replacing, with part number.",
        },
        {
          icon: CheckCircle2,
          color: "#10B981",
          title: "Verified Compatibility",
          description: "Every suggested part is validated against the exact model number from the QR scan. No guessing, no wrong orders, no returns due to incompatibility.",
        },
        {
          icon: Truck,
          color: "#6366F1",
          title: "Certified Supplier Network",
          description: "Parts are sourced from OEM-certified suppliers and delivered with authenticity guarantees. Next-day and same-day delivery available in major cities.",
        },
        {
          icon: Package,
          color: "#F59E0B",
          title: "Order Management",
          description: "Customers track their order status in real time. Brands get a dashboard showing parts demand by model, enabling better inventory planning.",
        },
        {
          icon: BarChart2,
          color: "#8B5CF6",
          title: "Parts Demand Analytics",
          description: "See which components fail most often across your product range. Use this data to improve product design and pre-stock high-demand service parts.",
        },
        {
          icon: ShieldCheck,
          color: "#EC4899",
          title: "Warranty-Safe Repairs",
          description: "Our system checks whether a part replacement is covered under warranty before offering the purchase option — directing customers to the right path automatically.",
        },
      ]}
      steps={[
        {
          number: "01",
          title: "Customer scans QR and describes the fault",
          description: "The AI already knows the product model from the QR scan. The customer describes what's wrong in plain language — no part numbers needed.",
        },
        {
          number: "02",
          title: "AI recommends the correct compatible part",
          description: "Our system cross-references the fault description with the product's service manual and BOM to identify the correct part, with full compatibility confirmation.",
        },
        {
          number: "03",
          title: "Customer orders with one click",
          description: "The part is ordered directly from a certified supplier. Payment is handled securely, and tracking updates are sent by SMS and email.",
        },
      ]}
      ctaHeading="Create a new revenue stream from spare parts"
      ctaBody="Brands using Scana's parts ordering feature generate an average $12 additional revenue per registered appliance per year — at zero fulfilment effort."
      ctaLabel="Enable parts ordering"
      ctaHref="/register?plan=growth"
      related={[
        { label: "Warranty Registration", href: "/services/warranty-registration", icon: ShieldPlus, color: "#4F46E5" },
        { label: "AI Chatbot Support",    href: "/services/ai-chatbot", icon: MessageCircle, color: "#10B981" },
        { label: "Manuals & FAQs",        href: "/services/manuals-faqs", icon: BookOpen, color: "#F59E0B" },
        { label: "Service Booking",        href: "/services/service-booking", icon: CalendarClock, color: "#8B5CF6" },
      ]}
    />
  );
}
