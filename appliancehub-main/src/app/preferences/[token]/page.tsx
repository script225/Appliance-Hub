"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Bell, Gift, Mail, MessageCircle, BellRing, Check, Loader2 } from "lucide-react";
import { api } from "@/lib/api-client";

type Prefs = {
  product: string; email: string | null; phone: string | null;
  email_enabled: boolean; push_enabled: boolean; whatsapp_enabled: boolean;
  consent_service: boolean; consent_marketing: boolean; unsubscribed: boolean;
};

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}

export default function PreferencesPage() {
  const { token } = useParams<{ token: string }>();
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.engagement.preferences(token)
      .then((r) => setPrefs(unwrap<Prefs>(r)))
      .catch((e) => setError(e instanceof Error ? e.message : "This link is no longer valid"));
  }, [token]);

  const update = async (key: string, body: Record<string, unknown>) => {
    setSaving(key);
    try {
      setPrefs(unwrap<Prefs>(await api.engagement.updatePreferences(token, body)));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setSaving(null);
    }
  };

  const row = (key: keyof Prefs, label: string, hint: string, Icon: typeof Bell, show = true) => show && prefs && (
    <button key={key} type="button" disabled={saving !== null} onClick={() => update(key, { [key]: !prefs[key] })}
      className="w-full flex items-center gap-3 p-4 rounded-2xl text-left cursor-pointer disabled:opacity-70"
      style={{ backgroundColor: "#FFFFFF", border: "1px solid #E4E4E0" }}>
      <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "#EEF2FF" }}>
        <Icon size={18} color="#6366F1" />
      </span>
      <span className="flex-1">
        <span className="block text-sm font-semibold" style={{ color: "#0D1117" }}>{label}</span>
        <span className="block text-xs" style={{ color: "#8A909E" }}>{hint}</span>
      </span>
      {saving === key ? <Loader2 size={16} className="animate-spin" color="#8A909E" /> : (
        <span className="w-11 h-6 rounded-full relative shrink-0" style={{ background: prefs[key] ? "#6366F1" : "#C8C8C2" }}>
          <span className="rounded-full bg-white absolute top-[3px] transition-all" style={{ width: 18, height: 18, left: prefs[key] ? 23 : 3 }} />
        </span>
      )}
    </button>
  );

  return (
    <main className="min-h-dvh flex items-start justify-center px-4 py-12" style={{ backgroundColor: "#F7F5FF", fontFamily: "var(--font-sans)" }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/scana-logo.svg" alt="Scana" className="w-12 h-12 mx-auto mb-3" />
          <h1 className="text-xl font-bold" style={{ color: "#1E1B4B" }}>Your notification settings</h1>
          {prefs && <p className="text-sm mt-1" style={{ color: "#5B5B7E" }}>For your {prefs.product}</p>}
        </div>

        {error && <p className="text-center text-sm rounded-xl p-4" style={{ backgroundColor: "#FEF2F2", color: "#B91C1C" }}>{error}</p>}
        {!prefs && !error && <div className="flex justify-center py-10"><Loader2 className="animate-spin" color="#8A909E" /></div>}

        {prefs && (
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] px-1" style={{ color: "#8A909E" }}>What we send</p>
            {row("consent_service", "Reminders & safety alerts", "Maintenance, warranty expiry and recalls", Bell)}
            {row("consent_marketing", "Offers & new launches", "From the manufacturer of this product", Gift)}

            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] px-1 pt-3" style={{ color: "#8A909E" }}>Where we send it</p>
            {row("email_enabled", "Email", prefs.email ?? "", Mail, Boolean(prefs.email))}
            {row("whatsapp_enabled", "WhatsApp", prefs.phone ?? "", MessageCircle, Boolean(prefs.phone))}
            {row("push_enabled", "Browser notifications", "On the device you allowed", BellRing)}

            <div className="pt-4 text-center space-y-2">
              {prefs.unsubscribed ? (
                <p className="text-sm font-semibold" style={{ color: "#047857" }}>You&apos;re unsubscribed from everything.</p>
              ) : (
                <button type="button" onClick={() => update("all", { unsubscribe_all: true })} disabled={saving !== null}
                  className="text-sm font-semibold underline underline-offset-4 cursor-pointer" style={{ color: "#B91C1C" }}>
                  Unsubscribe from everything
                </button>
              )}
              {saved && <p className="text-xs flex items-center justify-center gap-1" style={{ color: "#047857" }}><Check size={12} /> Saved</p>}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
