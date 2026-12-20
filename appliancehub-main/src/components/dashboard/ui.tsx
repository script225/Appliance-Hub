"use client";

import { motion } from "framer-motion";
import { Search, type LucideIcon } from "lucide-react";

/**
 * Small shared building blocks for the logged-in screens, so every page
 * uses the same cards, stat tiles, filters, badges and empty states.
 */

export const cardStyle = {
  backgroundColor: "var(--color-card)",
  border: "1px solid var(--color-border)",
  boxShadow: "var(--shadow-sm)",
} as const;

export function Panel({
  children, className = "", title, subtitle, actions, delay = 0, padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  delay?: number;
  padded?: boolean;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.2, 0, 0, 1] }}
      className={`rounded-2xl ${padded ? "p-5" : ""} ${className}`}
      style={cardStyle}
    >
      {(title || actions) && (
        <div className={`flex items-start justify-between gap-3 ${padded ? "mb-4" : "px-5 pt-5 mb-4"}`}>
          <div className="min-w-0">
            {title && <h3 className="font-bold text-sm" style={{ color: "var(--color-text)" }}>{title}</h3>}
            {subtitle && <p className="text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>{subtitle}</p>}
          </div>
          {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </motion.section>
  );
}

export function StatTile({
  icon: Icon, label, value, color = "#6366F1", hint, delay = 0,
}: {
  icon: LucideIcon; label: string; value: React.ReactNode; color?: string; hint?: React.ReactNode; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.2, 0, 0, 1] }}
      className="rounded-2xl p-4 flex items-center gap-3.5"
      style={cardStyle}
    >
      <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: color + "18" }}>
        <Icon size={18} style={{ color }} strokeWidth={1.9} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{label}</p>
        <p className="font-bold leading-tight" style={{ fontSize: "1.35rem", color: "var(--color-text)", letterSpacing: "-0.03em" }}>
          {value}
        </p>
        {hint && <p className="text-[11px] truncate" style={{ color: "var(--color-muted)" }}>{hint}</p>}
      </div>
    </motion.div>
  );
}

export function StatGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 | 5 }) {
  const lg = cols === 5 ? "lg:grid-cols-5" : cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";
  return <div className={`grid grid-cols-2 ${lg} gap-3 sm:gap-4 mb-6`}>{children}</div>;
}

export function SearchBox({
  value, onChange, placeholder = "Search…", className = "",
}: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label
      className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl focus-within:ring-2 focus-within:ring-indigo-200 ${className}`}
      style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}
    >
      <Search size={15} style={{ color: "var(--color-muted)" }} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 min-w-0 text-sm bg-transparent outline-none"
        style={{ color: "var(--color-text)", fontFamily: "var(--font-sans)" }}
      />
    </label>
  );
}

/** Pill filter row; pass `count` to show a number badge on each option. */
export function FilterChips<T extends string>({
  options, value, onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              background: active ? "var(--scana-gradient)" : "var(--color-card)",
              color: active ? "#FFFFFF" : "var(--color-sub)",
              border: `1px solid ${active ? "transparent" : "var(--color-border)"}`,
            }}
          >
            {o.label}
            {o.count !== undefined && (
              <span
                className="min-w-5 px-1.5 rounded-full text-[10px] leading-4 text-center"
                style={{
                  backgroundColor: active ? "rgba(255,255,255,0.25)" : "var(--color-surface)",
                  color: active ? "#FFFFFF" : "var(--color-muted)",
                }}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Underlined tab bar used inside a page (e.g. Catalog / Orders). */
export function TabBar<T extends string>({
  tabs, value, onChange,
}: {
  tabs: { value: T; label: string; icon?: LucideIcon; count?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 mb-5 overflow-x-auto" style={{ borderBottom: "1px solid var(--color-border)" }}>
      {tabs.map(({ value: v, label, icon: Icon, count }) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            className="relative flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap cursor-pointer"
            style={{ color: active ? "var(--color-primary-dark)" : "var(--color-muted)" }}
          >
            {Icon && <Icon size={15} />}
            {label}
            {count !== undefined && (
              <span className="text-[11px] px-1.5 rounded-full" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-muted)" }}>
                {count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId="tabbar-underline"
                className="absolute left-2 right-2 -bottom-px h-0.5 rounded-full"
                style={{ background: "var(--scana-gradient)" }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function StatusPill({ label, color, bg, icon: Icon }: { label: string; color: string; bg: string; icon?: LucideIcon }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap"
      style={{ color, backgroundColor: bg }}
    >
      {Icon ? <Icon size={11} /> : <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />}
      {label}
    </span>
  );
}

const AVATAR_COLORS = ["#6366F1", "#DB2777", "#0891B2", "#D97706", "#059669", "#9333EA"];

export function Avatar({ name, src, size = 32 }: { name?: string; src?: string | null; size?: number }) {
  const label = (name || "?").trim();
  const initials = label.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const color = AVATAR_COLORS[[...label].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={label} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="rounded-full flex items-center justify-center text-white font-bold shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(135deg, ${color}, ${color}B3)` }}
    >
      {initials}
    </span>
  );
}

export function EmptyState({
  icon: Icon, title, body, action,
}: { icon: LucideIcon; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-14 px-6">
      <span className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-primary-light)" }}>
        <Icon size={24} style={{ color: "var(--color-primary)" }} />
      </span>
      <p className="font-semibold text-sm" style={{ color: "var(--color-text)" }}>{title}</p>
      {body && <p className="text-xs mt-1 max-w-xs" style={{ color: "var(--color-muted)" }}>{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="p-4 space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 rounded-xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />
      ))}
    </div>
  );
}

/** Right-hand slide-over panel with a header. */
export function Drawer({
  open, onClose, title, subtitle, icon: Icon, color = "#6366F1", children,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  color?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <motion.div className="fixed inset-0 z-50 flex" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <motion.aside
        className="w-full sm:w-[480px] h-full overflow-y-auto shadow-2xl"
        style={{ backgroundColor: "var(--color-bg)" }}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <div
          className="sticky top-0 z-10 px-6 py-5 flex items-center gap-3"
          style={{ background: `linear-gradient(135deg, ${color}14, var(--color-card) 70%)`, borderBottom: "1px solid var(--color-border)" }}
        >
          {Icon && (
            <span className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{ background: `linear-gradient(135deg, ${color}, ${color}CC)` }}>
              <Icon size={18} color="#FFFFFF" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-bold truncate" style={{ color: "var(--color-text)" }}>{title}</p>
            {subtitle && <p className="text-xs truncate" style={{ color: "var(--color-muted)" }}>{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-lg cursor-pointer"
            style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", color: "var(--color-muted)" }}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="p-6 space-y-4">{children}</div>
      </motion.aside>
    </motion.div>
  );
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-bold uppercase tracking-[0.08em] mb-2" style={{ color: "var(--color-muted)" }}>{children}</p>
  );
}
