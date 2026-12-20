"use client";

import { ServicePageLayout } from "@/components/ui/service-page-layout";
import {
  CalendarClock, MapPin, Clock, Bell, Star, Wrench, ShieldPlus, MessageCircle, BookOpen, Package,
} from "lucide-react";

export default function ServiceBookingPage() {
  return (
    <ServicePageLayout
      accent="#8B5CF6"
      accentLight="#F5F3FF"
      badge="Service Booking"
      heading="Book a Certified Technician Without Leaving the QR Page"
      subheading="When an appliance needs a professional repair, customers book a certified technician directly from the Scana interface — with real-time availability, upfront pricing, and instant confirmation."
      heroImage="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=80"
      bullets={[
        "Real-time technician availability in the customer's area",
        "Upfront, transparent pricing before booking",
        "Instant booking confirmation and SMS reminders",
        "Post-repair review and rating system",
      ]}
      features={[
        {
          icon: MapPin,
          color: "#8B5CF6",
          title: "Local Technician Matching",
          description: "We automatically match the customer's postcode with certified technicians in their area who are qualified for their specific appliance type and brand.",
        },
        {
          icon: Clock,
          color: "#10B981",
          title: "Real-Time Availability",
          description: "Customers see live time slots — today, tomorrow, and the next 7 days — and pick a time that suits them without back-and-forth phone calls.",
        },
        {
          icon: CalendarClock,
          color: "#F59E0B",
          title: "Instant Confirmation",
          description: "Bookings are confirmed immediately by email and SMS, with calendar invites for both the customer and the technician. No waiting for a callback.",
        },
        {
          icon: Bell,
          color: "#EF4444",
          title: "Automated Reminders",
          description: "Customers receive reminders 24 hours and 1 hour before their appointment, reducing no-shows by up to 70% and keeping technician schedules efficient.",
        },
        {
          icon: Star,
          color: "#EC4899",
          title: "Ratings & Reviews",
          description: "After each job, customers rate the technician and leave feedback. Brands can monitor service quality across their entire authorised service network.",
        },
        {
          icon: Wrench,
          color: "#6366F1",
          title: "Warranty-Linked Bookings",
          description: "The system automatically checks whether the repair is under warranty before presenting booking options, routing warranty jobs to brand-funded service channels.",
        },
      ]}
      steps={[
        {
          number: "01",
          title: "Customer scans QR and requests a repair",
          description: "From the product page, the customer selects 'Book a Technician'. The system already knows their appliance model, so no model number entry is needed.",
        },
        {
          number: "02",
          title: "Available slots shown in real time",
          description: "Certified technicians near the customer's location are displayed with availability, pricing, and ratings. The customer picks a slot and confirms.",
        },
        {
          number: "03",
          title: "Technician arrives — job complete",
          description: "The technician receives the booking with all appliance details pre-loaded. After the repair, the customer rates the experience and the record is stored in the dashboard.",
        },
      ]}
      ctaHeading="Deliver a 5-star post-purchase experience"
      ctaBody="Brands using Scana's service booking feature report a 4.8★ average customer satisfaction score and a 35% reduction in unresolved repair escalations."
      ctaLabel="Set up service booking"
      ctaHref="/register?plan=growth"
      related={[
        { label: "Warranty Registration", href: "/services/warranty-registration", icon: ShieldPlus, color: "#4F46E5" },
        { label: "AI Chatbot Support",    href: "/services/ai-chatbot", icon: MessageCircle, color: "#10B981" },
        { label: "Manuals & FAQs",        href: "/services/manuals-faqs", icon: BookOpen, color: "#F59E0B" },
        { label: "Spare Parts",            href: "/services/spare-parts", icon: Package, color: "#EF4444" },
      ]}
    />
  );
}
