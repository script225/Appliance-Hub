"use client";

import { ServicePageLayout } from "@/components/ui/service-page-layout";
import {
  MessageCircle, Zap, Brain, Globe, ShieldCheck, BarChart2, ShieldPlus, BookOpen, Package, CalendarClock,
} from "lucide-react";

export default function AIChatbotPage() {
  return (
    <ServicePageLayout
      accent="#10B981"
      accentLight="#ECFDF5"
      badge="AI Chatbot Support"
      heading="Resolve 80% of Support Tickets Without a Human Agent"
      subheading="Scana's appliance-trained chatbot answers fault diagnosis, troubleshooting steps, warranty queries, and more — 24/7, in the customer's language, right from the QR scan."
      heroImage="https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=900&q=80"
      bullets={[
        "Trained on 50,000+ appliance manuals and support transcripts",
        "Handles fault diagnosis, troubleshooting, and claim filing",
        "Available 24/7 with sub-2-second response times",
        "Seamless escalation to human agents when needed",
      ]}
      features={[
        {
          icon: Brain,
          color: "#10B981",
          title: "Appliance-Native AI",
          description: "Unlike generic chatbots, our AI is fine-tuned specifically on appliance technical data — error codes, fault trees, part numbers, and repair procedures.",
        },
        {
          icon: Zap,
          color: "#F59E0B",
          title: "Instant Responses",
          description: "Average first-response time under 2 seconds. Customers get answers immediately, not after waiting on hold or navigating an IVR system.",
        },
        {
          icon: Globe,
          color: "#6366F1",
          title: "40+ Languages",
          description: "The chatbot auto-detects the customer's language and responds natively in over 40 languages, making global support effortless.",
        },
        {
          icon: ShieldCheck,
          color: "#4F46E5",
          title: "Claim Filing in Chat",
          description: "Customers can initiate, document, and submit a warranty or insurance claim entirely through the chat interface — no form-switching required.",
        },
        {
          icon: BarChart2,
          color: "#EC4899",
          title: "Conversation Analytics",
          description: "Every chat session is analysed to surface the most common issues, allowing your product and support teams to fix root causes proactively.",
        },
        {
          icon: MessageCircle,
          color: "#8B5CF6",
          title: "Custom Brand Voice",
          description: "Configure the chatbot's name, avatar, tone of voice, and escalation routing to match your brand guidelines perfectly.",
        },
      ]}
      steps={[
        {
          number: "01",
          title: "Customer opens the chat via QR scan",
          description: "The moment a customer scans the QR code on their appliance, the AI chatbot launches — already aware of the exact product model and the customer's warranty status.",
        },
        {
          number: "02",
          title: "AI diagnoses the issue and provides steps",
          description: "The customer describes their problem in plain language. The AI cross-references technical manuals and known fault trees to deliver accurate, step-by-step guidance.",
        },
        {
          number: "03",
          title: "Issue resolved or escalated",
          description: "If the AI resolves the issue, the session is logged. If escalation is needed, the full chat history is instantly handed to a human agent — no repeat explanations.",
        },
      ]}
      ctaHeading="Cut support costs by up to 60%"
      ctaBody="Brands using Scana's AI chatbot report an average 80% first-contact resolution rate and a 60% reduction in agent-handled tickets."
      ctaLabel="Get started"
      ctaHref="/register?plan=growth"
      related={[
        { label: "Warranty Registration", href: "/services/warranty-registration", icon: ShieldPlus, color: "#4F46E5" },
        { label: "Manuals & FAQs",        href: "/services/manuals-faqs", icon: BookOpen, color: "#F59E0B" },
        { label: "Spare Parts",            href: "/services/spare-parts", icon: Package, color: "#EF4444" },
        { label: "Service Booking",        href: "/services/service-booking", icon: CalendarClock, color: "#8B5CF6" },
      ]}
    />
  );
}
