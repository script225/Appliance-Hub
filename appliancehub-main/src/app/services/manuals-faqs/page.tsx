"use client";

import { ServicePageLayout } from "@/components/ui/service-page-layout";
import {
  BookOpen, Search, Download, Globe, RefreshCw, Video, ShieldPlus, MessageCircle, Package, CalendarClock,
} from "lucide-react";

export default function ManualsFaqsPage() {
  return (
    <ServicePageLayout
      accent="#F59E0B"
      accentLight="#FFFBEB"
      badge="Manuals & FAQs"
      heading="Every Manual, Every Answer — One Tap Away"
      subheading="Stop directing customers to cluttered support pages. Scana delivers the exact manual for their specific product model the instant they scan the QR code — in PDF, interactive web, and video formats."
      heroImage="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=900&q=80"
      bullets={[
        "Instant delivery of model-specific manuals on QR scan",
        "AI-powered search finds answers within the manual",
        "Video guides and interactive walkthroughs supported",
        "Automatic update when you publish revised documentation",
      ]}
      features={[
        {
          icon: Search,
          color: "#F59E0B",
          title: "AI-Powered Manual Search",
          description: "Customers type their question in plain language and our AI finds the exact page and section in the manual that answers it — no scrolling through 200 pages.",
        },
        {
          icon: Download,
          color: "#10B981",
          title: "Multi-Format Delivery",
          description: "Serve documentation as PDF, interactive HTML, or embedded video depending on what works best for your product type and customer base.",
        },
        {
          icon: Globe,
          color: "#6366F1",
          title: "Multilingual Manuals",
          description: "Upload your manual once and we serve auto-translated versions in 40+ languages based on the customer's device language settings.",
        },
        {
          icon: RefreshCw,
          color: "#EF4444",
          title: "Live Document Updates",
          description: "Push a revised manual or updated FAQ and all existing QR codes instantly serve the new version — no re-printing or re-stickering required.",
        },
        {
          icon: Video,
          color: "#8B5CF6",
          title: "Video Tutorials",
          description: "Attach how-to videos for installation, cleaning, and common repairs. Customers get the right video for their exact model — not a generic YouTube search.",
        },
        {
          icon: BookOpen,
          color: "#EC4899",
          title: "Smart FAQ Builder",
          description: "We automatically generate an FAQ for each product by analysing chat conversations and support tickets, surfacing the questions customers actually ask.",
        },
      ]}
      steps={[
        {
          number: "01",
          title: "Upload your documentation",
          description: "Upload PDF manuals, Word docs, or link to existing web pages in the Scana dashboard. We process and index them within minutes.",
        },
        {
          number: "02",
          title: "QR code links to the right document",
          description: "Every product QR code is tied to its exact manual. When a customer scans, they land on the correct document — not a generic support page.",
        },
        {
          number: "03",
          title: "Customer finds answers instantly",
          description: "Customers search, browse, or ask the AI. View analytics on what questions are most common and use them to improve your documentation.",
        },
      ]}
      ctaHeading="Turn your manuals into a self-service support engine"
      ctaBody="Brands using Scana's documentation platform see a 45% reduction in inbound support contacts within the first 90 days."
      ctaLabel="Start uploading for free"
      ctaHref="/register?plan=starter"
      related={[
        { label: "Warranty Registration", href: "/services/warranty-registration", icon: ShieldPlus, color: "#4F46E5" },
        { label: "AI Chatbot Support",    href: "/services/ai-chatbot", icon: MessageCircle, color: "#10B981" },
        { label: "Spare Parts",            href: "/services/spare-parts", icon: Package, color: "#EF4444" },
        { label: "Service Booking",        href: "/services/service-booking", icon: CalendarClock, color: "#8B5CF6" },
      ]}
    />
  );
}
