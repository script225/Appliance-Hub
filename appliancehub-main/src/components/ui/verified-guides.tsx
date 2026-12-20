"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, CheckCircle2, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { ItemBody } from "@/components/dashboard/knowledge-panel";
import { ScanaMascot } from "@/components/ui/scana-mascot";

type Item = { id: string; type: string; data: Record<string, any>; pages: number[] };

const SECTIONS: Array<{ type: string; label: string; color: string; bg: string }> = [
  { type: "error_code",      label: "Error codes",     color: "#D97706", bg: "#FEF3C7" },
  { type: "troubleshooting", label: "Troubleshooting", color: "#DB2777", bg: "#FCE7F3" },
  { type: "procedure",       label: "How-to guides",   color: "#4F46E5", bg: "#EEF2FF" },
  { type: "maintenance",     label: "Maintenance",     color: "#0D9488", bg: "#CCFBF1" },
  { type: "safety",          label: "Safety",          color: "#DC2626", bg: "#FEE2E2" },
  { type: "spec",            label: "Specifications",  color: "#9333EA", bg: "#F3E8FF" },
  { type: "warranty",        label: "Warranty",        color: "#0891B2", bg: "#CFFAFE" },
  { type: "faq",             label: "FAQs",            color: "#475569", bg: "#F1F5F9" },
];

/** Floating button + drawer showing manual-derived guides that passed OCR cross-verification. */
export function VerifiedGuides({ applianceId }: { applianceId: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res: any = await apiClient.getVerifiedGuides(applianceId);
        const data = res?.data ?? res;
        if (alive) setItems(Array.isArray(data?.items) ? data.items : []);
      } catch {
        /* guides are optional — the chat still works without them */
      }
    })();
    return () => { alive = false; };
  }, [applianceId]);

  if (!items.length) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed z-40 left-4 bottom-28 inline-flex items-center gap-2 pl-2 pr-4 py-2 rounded-full text-sm font-semibold text-white"
        style={{ background: "linear-gradient(135deg, #6366F1, #A855F7 55%, #EC4899)", boxShadow: "0 10px 28px rgba(168,85,247,0.35)" }}
      >
        <span className="w-7 h-7 rounded-full bg-white/90 inline-flex items-center justify-center">
          <BookOpenCheck size={15} color="#7C3AED" />
        </span>
        Verified guides · {items.length}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0" style={{ background: "rgba(30,27,75,0.35)" }} onClick={() => setOpen(false)} />
            <motion.aside
              className="relative h-full w-full max-w-md overflow-y-auto"
              style={{ background: "#F7F5FF" }}
              initial={{ x: 40 }} animate={{ x: 0 }} exit={{ x: 40 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
            >
              <div className="sticky top-0 z-10 p-4 flex items-center gap-3" style={{ background: "linear-gradient(135deg, #EEF2FF, #FCE7F3 60%, #FEF3C7)" }}>
                <ScanaMascot size={40} animated />
                <div className="flex-1">
                  <p className="font-bold" style={{ color: "#1E1B4B" }}>Verified guides</p>
                  <p className="text-xs flex items-center gap-1" style={{ color: "#047857" }}>
                    <CheckCircle2 size={12} /> Every item cross-checked against the manual
                  </p>
                </div>
                <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-full bg-white inline-flex items-center justify-center" aria-label="Close">
                  <X size={16} color="#1E1B4B" />
                </button>
              </div>

              <div className="p-4 space-y-5">
                {SECTIONS.map((s) => {
                  const list = items.filter((i) => i.type === s.type);
                  if (!list.length) return null;
                  return (
                    <section key={s.type}>
                      <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: s.color }}>{s.label}</p>
                      <div className="space-y-2">
                        {list.map((item) => (
                          <div key={item.id} className="rounded-xl p-3 bg-white text-sm" style={{ border: `1px solid ${s.bg}`, color: "#1E1B4B" }}>
                            <ItemBody type={item.type} d={item.data} />
                            {item.pages.length > 0 && (
                              <p className="mt-1.5 text-[11px]" style={{ color: "#8A909E" }}>Manual page {item.pages.join(", ")}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
