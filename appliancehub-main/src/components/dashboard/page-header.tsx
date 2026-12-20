"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

/**
 * Shared header for every logged-in screen: tinted icon chip, title, subtitle,
 * optional stats strip and an actions slot on the right.
 */
export function PageHeader({
  icon: Icon, title, subtitle, actions, color = "#6366F1", stats,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  color?: string;
  stats?: { label: string; value: React.ReactNode }[];
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
      className="relative overflow-hidden rounded-3xl p-5 sm:p-6 mb-6"
      style={{
        background: `linear-gradient(135deg, ${color}14 0%, #FFFFFF 55%, #FCE7F3 140%)`,
        border: "1px solid var(--color-border)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div
        className="absolute -right-10 -top-16 w-48 h-48 rounded-full pointer-events-none"
        style={{ background: `${color}12` }}
      />

      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <span
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: `linear-gradient(135deg, ${color}, ${color}CC)`, boxShadow: `0 8px 20px ${color}40` }}
          >
            <Icon size={22} color="#FFFFFF" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <h1
              className="font-bold tracking-tight truncate"
              style={{ fontSize: "clamp(1.25rem, 2.4vw, 1.6rem)", color: "var(--color-text)", letterSpacing: "-0.025em" }}
            >
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm mt-0.5" style={{ color: "var(--color-sub)" }}>{subtitle}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>

      {stats && stats.length > 0 && (
        <div className="relative flex flex-wrap gap-x-8 gap-y-3 mt-5 pt-4" style={{ borderTop: "1px dashed var(--color-border)" }}>
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-lg font-bold leading-none" style={{ color: "var(--color-text)" }}>{s.value}</p>
              <p className="text-[11px] mt-1 uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{s.label}</p>
            </div>
          ))}
        </div>
      )}
    </motion.header>
  );
}

/** Primary (gradient) button style shared by page header actions. */
export const primaryButton =
  "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer";
export const primaryButtonStyle = { background: "var(--scana-gradient)", boxShadow: "var(--shadow-indigo)" } as const;

/** Secondary (outlined) button style shared by page header actions. */
export const secondaryButton =
  "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer";
export const secondaryButtonStyle = {
  backgroundColor: "var(--color-card)",
  border: "1px solid var(--color-border)",
  color: "var(--color-sub)",
} as const;
