"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Gift, Bell, Copy, Check, X, Loader2, Mail, MessageCircle, BellRing } from "lucide-react";
import { api } from "@/lib/api-client";
import { pushSupport, subscribeToPush } from "@/lib/push";

type Moment = "warranty_registered" | "after_fix" | "maintenance" | "upgrade" | "browsing";

interface Offer {
  id: string;
  offer_type: string;
  headline: string;
  body: string | null;
  image_url: string | null;
  cta_label: string;
  coupon_code: string | null;
  click_url: string;
  sponsor: string;
}

const OPT_IN_KEY = (applianceId: string) => `scana_optin_${applianceId}`;

function readFlag(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeFlag(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* private mode */ }
}

/**
 * Shown under an assistant message at the right moment: the brand's offer
 * (if any) and, once per product, an opt-in for reminders.
 */
export function EngagementSlot({
  applianceId, sessionId, moment, accent, textColor, mutedColor, borderColor, surface,
}: {
  applianceId: string; sessionId: string | null; moment: Moment;
  accent: string; textColor: string; mutedColor: string; borderColor: string; surface: string;
}) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [copied, setCopied] = useState(false);
  const [showOptIn, setShowOptIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.engagement.placement(applianceId, moment, sessionId)
      .then((r: any) => { if (!cancelled) setOffer((r?.offer ?? r?.data?.offer) || null); })
      .catch(() => {});
    setShowOptIn(!readFlag(OPT_IN_KEY(applianceId)));
    return () => { cancelled = true; };
  }, [applianceId, moment, sessionId]);

  const copy = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3">
      {offer && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${borderColor}`, background: surface }}>
          {offer.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={offer.image_url} alt="" className="w-full h-32 object-cover" />
          )}
          <div className="p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em]" style={{ color: mutedColor }}>
              <Gift size={11} /> {offer.sponsor}
            </p>
            <p className="text-[14px] font-bold mt-1" style={{ color: textColor }}>{offer.headline}</p>
            {offer.body && <p className="text-[12px] mt-1 leading-relaxed" style={{ color: mutedColor }}>{offer.body}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <a href={offer.click_url} target="_blank" rel="noopener noreferrer sponsored"
                className="px-4 py-2 rounded-xl text-[12px] font-bold text-white" style={{ background: accent, textDecoration: "none" }}>
                {offer.cta_label}
              </a>
              {offer.coupon_code && (
                <button type="button" onClick={() => copy(offer.coupon_code!)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-mono font-semibold cursor-pointer"
                  style={{ border: `1px dashed ${accent}`, color: accent, background: "transparent" }}>
                  {copied ? <Check size={12} /> : <Copy size={12} />} {offer.coupon_code}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {showOptIn && (
        <ReminderOptIn applianceId={applianceId} sessionId={sessionId} accent={accent}
          textColor={textColor} mutedColor={mutedColor} borderColor={borderColor} surface={surface}
          onDone={(state) => { writeFlag(OPT_IN_KEY(applianceId), state); setShowOptIn(false); }} />
      )}
    </div>
  );
}

function ReminderOptIn({
  applianceId, sessionId, accent, textColor, mutedColor, borderColor, surface, onDone,
}: {
  applianceId: string; sessionId: string | null; accent: string; textColor: string; mutedColor: string;
  borderColor: string; surface: string; onDone: (state: "subscribed" | "dismissed") => void;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [usePush, setUsePush] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [canPush, setCanPush] = useState(false);

  useEffect(() => { setCanPush(pushSupport() !== "unsupported"); }, []);

  const SERVICE_TEXT = "Send me maintenance reminders, warranty-expiry alerts and safety recalls for this product.";
  const MARKETING_TEXT = "Also send me offers and new launches from the manufacturer. I can unsubscribe anytime.";

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      let push: Record<string, any> | null = null;
      if (usePush) {
        const r = await subscribeToPush();
        if (!r.subscription) {
          setError(r.reason ?? "Notifications couldn't be turned on.");
          if (!email && !phone) { setBusy(false); return; }
        }
        push = r.subscription;
      }
      await api.engagement.subscribe({
        appliance_id: applianceId,
        session_id: sessionId,
        email: email || undefined,
        phone: phone || undefined,
        push_subscription: push ?? undefined,
        email_enabled: Boolean(email),
        whatsapp_enabled: Boolean(phone),
        push_enabled: Boolean(push),
        consent_service: true,
        consent_marketing: marketing,
        consent_text: marketing ? `${SERVICE_TEXT} ${MARKETING_TEXT}` : SERVICE_TEXT,
      });
      setDone(true);
      setTimeout(() => onDone("subscribed"), 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save your preferences.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <p className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: "#059669" }}>
        <Check size={13} /> You&apos;re set. Every message has a link to change or stop it.
      </p>
    );
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-2xl px-4 py-3" style={{ border: `1px solid ${borderColor}`, background: surface }}>
        <Bell size={14} style={{ color: accent }} />
        <span className="text-[12px] flex-1 min-w-[160px]" style={{ color: textColor }}>Want a reminder when this needs cleaning or servicing?</span>
        <button type="button" onClick={() => setOpen(true)} className="px-3 py-1.5 rounded-full text-[12px] font-semibold text-white cursor-pointer" style={{ background: accent }}>
          Remind me
        </button>
        <button type="button" onClick={() => onDone("dismissed")} aria-label="No thanks" className="p-1 cursor-pointer" style={{ color: mutedColor }}>
          <X size={14} />
        </button>
      </div>
    );
  }

  const input = "w-full px-3 py-2 rounded-xl text-[13px] outline-none";
  const inputStyle = { border: `1px solid ${borderColor}`, background: "transparent", color: textColor };
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl p-4 space-y-3" style={{ border: `1px solid ${borderColor}`, background: surface }}>
      <p className="text-[13px] font-bold flex items-center gap-1.5" style={{ color: textColor }}><Bell size={14} style={{ color: accent }} /> Reminders for this product</p>
      <div className="space-y-2">
        <label className="flex items-center gap-2">
          <Mail size={13} style={{ color: mutedColor }} />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className={input} style={inputStyle} />
        </label>
        <label className="flex items-center gap-2">
          <MessageCircle size={13} style={{ color: mutedColor }} />
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number, e.g. +91 98765 43210" className={input} style={inputStyle} />
        </label>
        {canPush && (
          <label className="flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: textColor }}>
            <input type="checkbox" checked={usePush} onChange={(e) => setUsePush(e.target.checked)} />
            <BellRing size={13} style={{ color: mutedColor }} /> Browser notifications on this device
          </label>
        )}
      </div>
      <p className="text-[11px] leading-relaxed" style={{ color: mutedColor }}>✓ {SERVICE_TEXT}</p>
      <label className="flex items-start gap-2 text-[11px] leading-relaxed cursor-pointer" style={{ color: mutedColor }}>
        <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5" />
        {MARKETING_TEXT}
      </label>
      {error && <p className="text-[11px]" style={{ color: "#DC2626" }}>{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={submit} disabled={busy || (!email && !phone && !usePush)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-bold text-white disabled:opacity-50 cursor-pointer" style={{ background: accent }}>
          {busy && <Loader2 size={12} className="animate-spin" />} Save
        </button>
        <button type="button" onClick={() => onDone("dismissed")} className="px-3 py-2 text-[12px] cursor-pointer" style={{ color: mutedColor }}>No thanks</button>
      </div>
    </motion.div>
  );
}
