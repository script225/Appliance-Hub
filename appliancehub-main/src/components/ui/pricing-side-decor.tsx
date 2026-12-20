"use client";

import { motion } from "framer-motion";

/** Fills wide viewports so pricing pages don't feel empty on the sides */
export function PricingSideDecor({ accent = "#6366F1" }: { accent?: string }) {
  return (
    <>
      <div className="pointer-events-none hidden xl:block absolute left-4 top-32 w-48 space-y-4 opacity-90">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="rounded-2xl p-4 backdrop-blur-sm"
          style={{
            backgroundColor: "var(--color-card)",
            border: "1px solid var(--color-border)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: accent }}>
            QR scans
          </p>
          <p className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>+24%</p>
          <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>vs last month</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
          className="rounded-2xl p-3 h-28 overflow-hidden"
          style={{ border: "1px solid var(--color-border)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1611162617474-5b21e039e998?w=200&q=80"
            alt=""
            className="w-full h-full object-cover rounded-lg opacity-80"
          />
        </motion.div>
      </div>

      <div className="pointer-events-none hidden xl:block absolute right-4 top-40 w-52 space-y-4 opacity-90">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="rounded-2xl p-4 backdrop-blur-sm"
          style={{
            background: `linear-gradient(135deg, ${accent}18 0%, var(--color-card) 100%)`,
            border: `1px solid ${accent}33`,
            boxShadow: "var(--shadow-md)",
          }}
        >
          <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-text)" }}>
            No contracts
          </p>
          <p className="text-[11px] leading-relaxed" style={{ color: "var(--color-sub)" }}>
            No contracts · Cancel any time
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="rounded-2xl p-4"
          style={{
            backgroundColor: "var(--color-card)",
            border: "1px solid var(--color-border)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div className="flex gap-1 mb-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-8 flex-1 rounded"
                style={{
                  backgroundColor: i <= 4 ? `${accent}${40 + i * 10}` : "var(--color-surface)",
                }}
              />
            ))}
          </div>
          <p className="text-[10px]" style={{ color: "var(--color-muted)" }}>AI resolution rate</p>
        </motion.div>
      </div>

      <div
        className="pointer-events-none absolute -left-40 top-20 w-[420px] h-[420px] rounded-full opacity-[0.06]"
        style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 70%)` }}
      />
      <div
        className="pointer-events-none absolute -right-40 bottom-20 w-[480px] h-[480px] rounded-full opacity-[0.05]"
        style={{ background: "radial-gradient(circle, #8B5CF6 0%, transparent 70%)" }}
      />
    </>
  );
}
