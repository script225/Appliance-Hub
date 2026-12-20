import type { ElementType } from "react";
import {
  Zap, ShieldCheck, Users, Globe, BarChart2, Headphones, QrCode,
  MessageSquare, FileText, Package, CalendarClock, Code, Building2,
} from "lucide-react";

export type PlanId = "starter" | "growth" | "enterprise";

export interface PlanHighlight {
  icon: ElementType;
  color: string;
  title: string;
  description: string;
  image: string;
}

export interface PlanStep {
  number: string;
  title: string;
  description: string;
}

export interface PlanFAQ {
  q: string;
  a: string;
}

export interface PricingPlan {
  id: PlanId;
  name: string;
  monthly: number | null;
  annual: number | null;
  desc: string;
  longDescription: string;
  badge: string | null;
  accent: string;
  accentLight: string;
  image: string;
  heroImage: string;
  tagline: string;
  features: string[];
  cta: string;
  highlight: boolean;
  idealFor: string[];
  useCases: string[];
  highlights: PlanHighlight[];
  steps: PlanStep[];
  gallery: string[];
  faq: PlanFAQ[];
}

export const pricingPlans: PricingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    monthly: 49,
    annual: 39,
    desc: "For small brands launching their first connected product.",
    longDescription:
      "Starter gives you everything to launch your first QR-powered appliance experience — without engineering overhead. Upload manuals, generate QR codes, and let AI handle warranty questions and FAQs from day one.",
    badge: null,
    accent: "#6366F1",
    accentLight: "#EEF2FF",
    image: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600&q=80",
    heroImage: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=1200&q=80",
    tagline: "Perfect for getting started",
    features: [
      "Up to 5 product SKUs",
      "QR code generation & hosting",
      "AI chatbot on every QR",
      "Warranty claim automation",
      "Manual & FAQ look-up",
      "Email support (48h SLA)",
      "Basic analytics dashboard",
      "1 team member",
    ],
    cta: "Get started",
    highlight: false,
    idealFor: [
      "Indie appliance brands with 1–5 SKUs",
      "D2C startups testing connected support",
      "Teams replacing email-only warranty flows",
    ],
    useCases: [
      "Launch QR on product packaging in under 24 hours",
      "Deflect repetitive manual & warranty questions",
      "Track scans and claims in one dashboard",
    ],
    highlights: [
      {
        icon: QrCode,
        color: "#6366F1",
        title: "QR codes per SKU",
        description: "Generate branded QR codes for every product model. Customers scan and land on a chatbot that already knows their appliance.",
        image: "https://images.unsplash.com/photo-1611162617474-5b21e039e998?w=600&q=80",
      },
      {
        icon: MessageSquare,
        color: "#10B981",
        title: "AI chatbot included",
        description: "Answer troubleshooting, warranty, and manual questions automatically — trained on the documents you upload.",
        image: "https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=600&q=80",
      },
      {
        icon: FileText,
        color: "#F59E0B",
        title: "Claims & manuals",
        description: "Customers file warranty claims and look up manuals without calling support. You see every interaction in analytics.",
        image: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=600&q=80",
      },
    ],
    steps: [
      {
        number: "01",
        title: "Add your products",
        description: "Enter model name, SKU, and category. Upload PDF manuals and warranty terms for each appliance.",
      },
      {
        number: "02",
        title: "Print QR codes",
        description: "Download QR stickers for packaging. Each scan opens your branded support experience instantly.",
      },
      {
        number: "03",
        title: "Let AI handle support",
        description: "Customers get answers 24/7. You review claims and analytics from a single dashboard.",
      },
    ],
    gallery: [
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80",
      "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&q=80",
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=400&q=80",
    ],
    faq: [
      {
        q: "How many products can I add on Starter?",
        a: "Up to 5 unique SKUs. Each SKU can have unlimited QR scans and customer sessions.",
      },
      {
        q: "How quickly can I go live?",
        a: "Most brands are live within 24 hours — upload your products, print QR stickers, and you're done.",
      },
    ],
  },
  {
    id: "growth",
    name: "Growth",
    monthly: 149,
    annual: 119,
    desc: "For scaling brands expanding their product catalog.",
    longDescription:
      "Growth is our most popular plan for brands scaling post-purchase support across a larger catalog. Add spare-parts ordering, service booking, custom branding, and deeper analytics — while keeping setup simple for your team.",
    badge: "Most popular",
    accent: "#4F46E5",
    accentLight: "#EEF2FF",
    image: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=600&q=80",
    heroImage: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=1200&q=80",
    tagline: "Everything you need to scale",
    features: [
      "Up to 50 product SKUs",
      "Everything in Starter",
      "Spare parts AI ordering",
      "Service booking integration",
      "Full analytics + exports",
      "Custom chatbot branding",
      "Priority support (8h SLA)",
      "Up to 5 team members",
      "API access (read-only)",
      "Multilingual support (40+ langs)",
    ],
    cta: "Get started",
    highlight: true,
    idealFor: [
      "Brands with 10–50 active SKUs",
      "Teams needing spare parts & booking flows",
      "Support leaders who want exportable analytics",
    ],
    useCases: [
      "Scale QR support across a full product line",
      "Reduce agent tickets with AI + self-service booking",
      "Brand the chatbot to match packaging and website",
    ],
    highlights: [
      {
        icon: Package,
        color: "#7C3AED",
        title: "Spare parts ordering",
        description: "Customers find and order the right part from your catalog via chat — fewer wrong orders and faster repairs.",
        image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&q=80",
      },
      {
        icon: CalendarClock,
        color: "#EC4899",
        title: "Service booking",
        description: "Book certified technicians with upfront pricing and instant confirmation — right from the QR experience.",
        image: "https://images.unsplash.com/photo-1621905251189-08b45d6f2690?w=600&q=80",
      },
      {
        icon: BarChart2,
        color: "#0891B2",
        title: "Advanced analytics",
        description: "See scan trends, top issues, and claim volumes. Export data for your BI tools and product teams.",
        image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&q=80",
      },
    ],
    steps: [
      {
        number: "01",
        title: "Onboard your catalog",
        description: "Import up to 50 SKUs with documents, branding, and team permissions in one afternoon.",
      },
      {
        number: "02",
        title: "Enable commerce & booking",
        description: "Turn on spare parts and technician booking so customers complete journeys without leaving chat.",
      },
      {
        number: "03",
        title: "Optimise with data",
        description: "Use analytics to fix documentation gaps, reduce claims, and improve product quality over time.",
      },
    ],
    gallery: [
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&q=80",
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&q=80",
      "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&q=80",
    ],
    faq: [
      {
        q: "Can I upgrade from Starter?",
        a: "Yes. Upgrading to Growth takes effect immediately with pro-rata billing for the remainder of your cycle.",
      },
      {
        q: "What's included in custom branding?",
        a: "Bot name, welcome message, colours, and avatar — matching your brand on every QR landing page.",
      },
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    monthly: null,
    annual: null,
    desc: "For large manufacturers with complex catalogs and compliance needs.",
    longDescription:
      "Enterprise is built for global manufacturers who need unlimited scale, compliance controls, SSO, webhooks, and a dedicated success partner. We tailor deployment, integrations, and SLAs to your organisation.",
    badge: null,
    accent: "#0F172A",
    accentLight: "#F1F5F9",
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&q=80",
    heroImage: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&q=80",
    tagline: "Built for the biggest brands",
    features: [
      "Unlimited SKUs",
      "Everything in Growth",
      "White-label deployment",
      "API access & webhooks",
      "SSO / SAML",
      "Custom data retention policy",
      "Dedicated success manager",
      "SLA guarantee (99.9% uptime)",
      "Unlimited team members",
      "Custom integrations",
    ],
    cta: "Talk to sales",
    highlight: false,
    idealFor: [
      "Global OEMs with hundreds of SKUs",
      "Regulated industries needing custom retention",
      "IT teams requiring SSO and full API access",
    ],
    useCases: [
      "Deploy white-label QR support across regions",
      "Integrate with ERP, CRM, and ticketing via webhooks",
      "Meet enterprise security and uptime requirements",
    ],
    highlights: [
      {
        icon: Building2,
        color: "#0F172A",
        title: "White-label platform",
        description: "Your domain, your branding, your customer experience — Scana runs invisibly behind the scenes.",
        image: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80",
      },
      {
        icon: Code,
        color: "#4F46E5",
        title: "API & webhooks",
        description: "Full read/write API, event webhooks, and custom integrations built with your engineering team.",
        image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&q=80",
      },
      {
        icon: ShieldCheck,
        color: "#10B981",
        title: "Enterprise SLA & SSO",
        description: "99.9% uptime guarantee, SAML/SSO, custom data policies, and a dedicated customer success manager.",
        image: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&q=80",
      },
    ],
    steps: [
      {
        number: "01",
        title: "Discovery & scoping",
        description: "We map your catalog, regions, integrations, and compliance requirements with your stakeholders.",
      },
      {
        number: "02",
        title: "Custom deployment",
        description: "White-label setup, SSO, webhooks, and pilot rollout with dedicated onboarding support.",
      },
      {
        number: "03",
        title: "Ongoing partnership",
        description: "Your CSM monitors adoption, trains teams, and coordinates roadmap items for your organisation.",
      },
    ],
    gallery: [
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&q=80",
      "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&q=80",
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=400&q=80",
    ],
    faq: [
      {
        q: "How is Enterprise priced?",
        a: "Pricing is based on SKU volume, regions, and integration scope. Contact sales for a tailored quote.",
      },
      {
        q: "Do you support on-premise deployment?",
        a: "We offer dedicated cloud tenancy and custom deployment options for qualified enterprise accounts.",
      },
    ],
  },
];

export function getPlanById(id: string): PricingPlan | undefined {
  return pricingPlans.find((p) => p.id === id);
}

export const trustLogos = ["Samsung", "Bosch", "LG", "Miele", "Dyson", "Philips"];

export const compareCategories = [
  {
    label: "Core Platform",
    rows: [
      { feature: "Product SKUs", starter: "5", growth: "50", enterprise: "Unlimited" },
      { feature: "QR code generation", starter: true, growth: true, enterprise: true },
      { feature: "Custom QR domains", starter: false, growth: true, enterprise: true },
      { feature: "White-label platform", starter: false, growth: false, enterprise: true },
    ],
  },
  {
    label: "Services",
    rows: [
      { feature: "Warranty registration", starter: true, growth: true, enterprise: true },
      { feature: "AI chatbot support", starter: true, growth: true, enterprise: true },
      { feature: "Manuals & FAQs", starter: true, growth: true, enterprise: true },
      { feature: "Spare parts ordering", starter: false, growth: true, enterprise: true },
      { feature: "Service booking", starter: false, growth: true, enterprise: true },
    ],
  },
  {
    label: "AI & Customisation",
    rows: [
      { feature: "40+ language support", starter: false, growth: true, enterprise: true },
      { feature: "Custom chatbot branding", starter: false, growth: true, enterprise: true },
      { feature: "Smart FAQ auto-generation", starter: false, growth: true, enterprise: true },
      { feature: "AI conversation analytics", starter: false, growth: true, enterprise: true },
    ],
  },
  {
    label: "Integrations & API",
    rows: [
      { feature: "API access", starter: false, growth: "Read-only", enterprise: "Full" },
      { feature: "Webhooks", starter: false, growth: false, enterprise: true },
      { feature: "SSO / SAML", starter: false, growth: false, enterprise: true },
      { feature: "Custom integrations", starter: false, growth: false, enterprise: true },
    ],
  },
  {
    label: "Support",
    rows: [
      { feature: "Support SLA", starter: "48h", growth: "8h", enterprise: "2h" },
      { feature: "Priority support", starter: false, growth: true, enterprise: true },
      { feature: "Dedicated CSM", starter: false, growth: false, enterprise: true },
      { feature: "Onboarding session", starter: false, growth: false, enterprise: true },
    ],
  },
];

export const pricingFAQ = [
  {
    q: "How do I get started?",
    a: "Sign up, choose a plan, and you're live within 24 hours. Upload your products, generate QR codes, and print the stickers — no engineering work required.",
  },
  {
    q: "What happens to my data if I cancel?",
    a: "Your data is retained for 30 days after cancellation. You can export everything during that window. After 30 days, data is permanently deleted.",
  },
  {
    q: "Can I switch plans mid-cycle?",
    a: "Yes. Upgrading takes effect immediately and you're billed pro-rata for the remainder of the cycle. Downgrading takes effect at the start of the next billing period.",
  },
  {
    q: "Do you offer discounts for annual billing?",
    a: "Yes — paying annually saves you approximately 20% compared to monthly billing. The discounted prices are shown when you toggle to Annual above.",
  },
  {
    q: "How does per-SKU pricing work?",
    a: "A SKU is one unique product model. You can have unlimited QR codes and registrations per SKU. The limit is on how many distinct product models you can add to the platform.",
  },
  {
    q: "Is there a discount for non-profits or startups?",
    a: "Yes — we offer 40% off all plans for registered non-profits and early-stage startups (under 2 years old, pre-Series A). Email sales@scana.in with proof of status.",
  },
];

export const whyScana = [
  { icon: Zap, color: "#F59E0B", title: "Live in under a day", desc: "Print QR stickers, upload your products, and go live. No dev work required — our onboarding takes hours, not weeks." },
  { icon: ShieldCheck, color: "#10B981", title: "Live in under a day", desc: "Upload products, generate QR codes, print stickers — no engineering work, no waiting weeks." },
  { icon: Users, color: "#6366F1", title: "120+ brands already using it", desc: "From boutique appliance makers to global manufacturers — brands of every size trust Scana." },
  { icon: Globe, color: "#8B5CF6", title: "40+ languages", desc: "Your customers are global. Scana auto-detects language and responds natively." },
  { icon: BarChart2, color: "#EC4899", title: "Real analytics", desc: "Know which products get scanned, what customers ask, and which claims are filed — in real time." },
  { icon: Headphones, color: "#EF4444", title: "Human backup, always", desc: "Our AI resolves 80% of contacts. For the rest, seamless handoff to human agents." },
];
