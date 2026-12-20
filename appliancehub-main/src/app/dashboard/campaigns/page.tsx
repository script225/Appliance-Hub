"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Megaphone, Plus, Users, Send, Radio, BarChart3, Edit3, Trash2, Play, Pause, Gift, Eye,
  MousePointerClick, Mail, MessageCircle, BellRing, MessageSquare, CheckCircle2, XCircle,
  Clock, AlertTriangle, Copy, Check, Loader2, Info, type LucideIcon,
} from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle, secondaryButton, secondaryButtonStyle } from "@/components/dashboard/page-header";
import {
  Panel, StatTile, StatGrid, TabBar, StatusPill, EmptyState, LoadingRows, Drawer, FieldLabel,
} from "@/components/dashboard/ui";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/hooks";
import { subscribeToPush } from "@/lib/push";

type Tab = "campaigns" | "audience" | "messages" | "channels";

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}
const when = (v?: string | null) => (v ? new Date(v).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—");

const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
const inputStyle = { backgroundColor: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" } as const;
const box = { backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" } as const;

const OFFER_TYPES = [
  { value: "accessory", label: "Accessory" },
  { value: "consumable", label: "Consumable / filter" },
  { value: "extended_warranty", label: "Extended warranty" },
  { value: "service_plan", label: "Service plan" },
  { value: "upgrade", label: "Upgrade / trade-in" },
  { value: "new_launch", label: "New launch" },
  { value: "other", label: "Other" },
];

const MOMENTS: Array<{ value: string; label: string; hint: string }> = [
  { value: "after_fix", label: "After a fix", hint: "Customer confirmed the AI solved their problem" },
  { value: "warranty_registered", label: "Warranty registered", hint: "Right after registering the product" },
  { value: "maintenance", label: "Maintenance questions", hint: "Asked how to clean or service it" },
  { value: "upgrade", label: "Upgrade moment", hint: "Old product or costly repair (used by upgrade offers)" },
  { value: "browsing", label: "Any time", hint: "Lowest priority — general product questions" },
];

const CHANNELS: Array<{ value: string; label: string; icon: LucideIcon; hint: string }> = [
  { value: "chat", label: "Chat page", icon: MessageSquare, hint: "Shown at the chosen moments" },
  { value: "email", label: "Email", icon: Mail, hint: "Sent when you press Send" },
  { value: "push", label: "Browser push", icon: BellRing, hint: "Sent when you press Send" },
  { value: "whatsapp", label: "WhatsApp", icon: MessageCircle, hint: "Needs an approved Meta template" },
];

const STATUS: Record<string, { label: string; color: string; bg: string }> = {
  draft:  { label: "Draft",  color: "#475569", bg: "#F1F5F9" },
  active: { label: "Active", color: "#047857", bg: "#D1FAE5" },
  paused: { label: "Paused", color: "#B45309", bg: "#FEF3C7" },
  ended:  { label: "Ended",  color: "#475569", bg: "#F1F5F9" },
};

const BLANK = {
  name: "", offer_type: "accessory", headline: "", body: "", image_url: "", cta_label: "Shop now", cta_url: "",
  coupon_code: "", target_appliance_ids: [] as string[], target_categories: [] as string[],
  moments: ["after_fix"], channels: ["chat"], starts_at: "", ends_at: "", priority: 0,
};

export default function CampaignsPage() {
  const [tab, setTab] = useState<Tab>("campaigns");
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>
      <PageHeader
        icon={Megaphone}
        title="Campaigns"
        subtitle="Reach owners of your products at the right moment — after a fix, at registration, when maintenance is due — only with their consent."
        color="#DB2777"
      />
      <TabBar value={tab} onChange={setTab} tabs={[
        { value: "campaigns", label: "Campaigns", icon: Megaphone },
        { value: "audience", label: "Audience", icon: Users },
        { value: "messages", label: "Messages", icon: Send },
        { value: "channels", label: "Channels", icon: Radio },
      ]} />
      {tab === "campaigns" && <CampaignsTab />}
      {tab === "audience" && <AudienceTab />}
      {tab === "messages" && <MessagesTab />}
      {tab === "channels" && <ChannelsTab />}
    </div>
  );
}

// ── Campaigns ───────────────────────────────────────────────────────────────

function CampaignsTab() {
  const { user } = useAuth();
  const [list, setList] = useState<any[] | null>(null);
  const [appliances, setAppliances] = useState<any[]>([]);
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [sendFor, setSendFor] = useState<{ campaign: any; audience: any } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    api.engagement.campaigns().then((r) => setList(unwrap<any[]>(r) ?? [])).catch(() => setList([]));
  }, []);
  useEffect(() => {
    load();
    if (user?.business_id) {
      api.dashboard.getAppliances(user.business_id, 200).then((r) => {
        const rows = unwrap<any[]>(r);
        setAppliances(Array.isArray(rows) ? rows : []);
      }).catch(() => setAppliances([]));
    }
  }, [load, user?.business_id]);

  const categories = useMemo(() => [...new Set(appliances.map((a) => a.category).filter(Boolean))], [appliances]);

  const openNew = () => { setForm({ ...BLANK }); setEditingId(null); setError(null); };
  const openEdit = (c: any) => {
    setForm({
      name: c.name, offer_type: c.offer_type, headline: c.headline, body: c.body ?? "", image_url: c.image_url ?? "",
      cta_label: c.cta_label, cta_url: c.cta_url, coupon_code: c.coupon_code ?? "",
      target_appliance_ids: c.target_appliance_ids ?? [], target_categories: c.target_categories ?? [],
      moments: c.moments ?? [], channels: c.channels ?? [],
      starts_at: c.starts_at ? c.starts_at.slice(0, 10) : "", ends_at: c.ends_at ? c.ends_at.slice(0, 10) : "",
      priority: c.priority ?? 0,
    });
    setEditingId(c.id);
    setError(null);
  };

  const save = async () => {
    if (!form) return;
    setBusy("save");
    setError(null);
    const payload = { ...form, starts_at: form.starts_at || null, ends_at: form.ends_at || null, name: form.name || form.headline };
    try {
      if (editingId) await api.engagement.updateCampaign(editingId, payload);
      else await api.engagement.createCampaign(payload);
      setForm(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setBusy(null);
    }
  };

  const setStatus = async (c: any, status: string) => {
    setBusy(c.id);
    try { await api.engagement.updateCampaign(c.id, { status }); load(); } finally { setBusy(null); }
  };

  const remove = async (c: any) => {
    if (!confirm(`Delete "${c.name}"? Its stats are deleted too.`)) return;
    setBusy(c.id);
    try { await api.engagement.deleteCampaign(c.id); load(); } finally { setBusy(null); }
  };

  const openSend = async (c: any) => {
    setBusy(c.id);
    try {
      const a = unwrap<any>(await api.engagement.audience(c.id));
      setSendFor({ campaign: c, audience: a });
    } finally { setBusy(null); }
  };

  const confirmSend = async () => {
    if (!sendFor) return;
    setBusy("send");
    try {
      const r = unwrap<any>(await api.engagement.sendCampaign(sendFor.campaign.id));
      setNotice(`Queued ${r.queued} message${r.queued === 1 ? "" : "s"} for "${sendFor.campaign.name}".`);
      setSendFor(null);
      load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Couldn't send");
    } finally {
      setBusy(null);
    }
  };

  const openStats = async (c: any) => {
    setStats({ loading: true, campaign: c });
    try { setStats(unwrap<any>(await api.engagement.campaignStats(c.id))); } catch { setStats(null); }
  };

  const toggle = (key: "moments" | "channels" | "target_appliance_ids" | "target_categories", value: string) => {
    if (!form) return;
    const cur = form[key];
    setForm({ ...form, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] });
  };

  const totals = (list ?? []).reduce((t, c) => ({ imp: t.imp + c.impressions, sends: t.sends + c.sends, clicks: t.clicks + c.clicks }), { imp: 0, sends: 0, clicks: 0 });

  return (
    <div className="space-y-4">
      <StatGrid cols={4}>
        <StatTile icon={Megaphone} label="Active campaigns" value={(list ?? []).filter((c) => c.status === "active").length} color="#DB2777" />
        <StatTile icon={Eye} label="Shown in chat" value={totals.imp} color="#6366F1" />
        <StatTile icon={Send} label="Messages sent" value={totals.sends} color="#0891B2" />
        <StatTile icon={MousePointerClick} label="Clicks" value={totals.clicks} color="#059669"
          hint={totals.imp + totals.sends ? `${Math.round((totals.clicks / (totals.imp + totals.sends)) * 1000) / 10}% click rate` : undefined} />
      </StatGrid>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" style={{ color: "var(--color-sub)" }}>Offers never appear during a safety stop, an active safety recall or while a customer is still stuck.</p>
        <button onClick={openNew} className={primaryButton} style={primaryButtonStyle}><Plus size={15} /> New campaign</button>
      </div>
      {notice && <p className="text-sm rounded-xl px-4 py-3" style={{ backgroundColor: "#ECFDF5", color: "#047857" }}>{notice}</p>}

      {list === null ? (
        <Panel padded={false}><LoadingRows /></Panel>
      ) : list.length === 0 ? (
        <Panel>
          <EmptyState icon={Gift} title="No campaigns yet"
            body="Start with a filter or care-kit offer shown after the AI fixes a problem — the moment customers are happiest."
            action={<button onClick={openNew} className={primaryButton} style={primaryButtonStyle}><Plus size={15} /> New campaign</button>} />
        </Panel>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {list.map((c) => {
            const st = STATUS[c.status] ?? STATUS.draft;
            const views = c.impressions + c.sends;
            const outbound = (c.channels ?? []).some((ch: string) => ch !== "chat");
            return (
              <Panel key={c.id}>
                <div className="flex gap-4">
                  {c.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image_url} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0" />
                  ) : (
                    <span className="w-20 h-20 rounded-xl flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg,#FCE7F3,#EEF2FF)" }}>
                      <Gift size={26} color="#DB2777" />
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill label={st.label} color={st.color} bg={st.bg} />
                      <span className="text-[11px]" style={{ color: "var(--color-muted)" }}>{OFFER_TYPES.find((o) => o.value === c.offer_type)?.label}</span>
                    </div>
                    <p className="font-bold mt-1 truncate" style={{ color: "var(--color-text)" }}>{c.headline}</p>
                    <p className="text-xs mt-0.5 line-clamp-2" style={{ color: "var(--color-sub)" }}>{c.body}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {(c.channels ?? []).map((ch: string) => {
                        const meta = CHANNELS.find((x) => x.value === ch);
                        return meta ? <span key={ch} className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-sub)" }}><meta.icon size={10} /> {meta.label}</span> : null;
                      })}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-4 rounded-xl p-3 text-center" style={{ backgroundColor: "var(--color-bg)" }}>
                  {[
                    ["Shown", c.impressions], ["Sent", c.sends], ["Clicks", c.clicks],
                    ["CTR", views ? `${Math.round((c.clicks / views) * 1000) / 10}%` : "—"],
                  ].map(([label, value]) => (
                    <div key={label as string}>
                      <p className="text-sm font-bold" style={{ color: "var(--color-text)" }}>{value}</p>
                      <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{label}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  {c.status === "active" ? (
                    <button onClick={() => setStatus(c, "paused")} disabled={busy === c.id} className={secondaryButton} style={secondaryButtonStyle}><Pause size={14} /> Pause</button>
                  ) : c.status !== "ended" ? (
                    <button onClick={() => setStatus(c, "active")} disabled={busy === c.id} className={primaryButton} style={primaryButtonStyle}><Play size={14} /> Activate</button>
                  ) : null}
                  {outbound && c.status === "active" && (
                    <button onClick={() => openSend(c)} disabled={busy === c.id} className={secondaryButton} style={secondaryButtonStyle}>
                      {busy === c.id ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send
                    </button>
                  )}
                  <button onClick={() => openStats(c)} className={secondaryButton} style={secondaryButtonStyle}><BarChart3 size={14} /> Stats</button>
                  <button onClick={() => openEdit(c)} className={secondaryButton} style={secondaryButtonStyle}><Edit3 size={14} /></button>
                  <button onClick={() => remove(c)} disabled={busy === c.id} className="ml-auto flex items-center px-3 py-2 rounded-xl cursor-pointer" style={{ color: "#DC2626", backgroundColor: "#FEF2F2" }}><Trash2 size={14} /></button>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {/* Create / edit */}
      <AnimatePresence>
        {form && (
          <Drawer open onClose={() => setForm(null)} icon={Megaphone} color="#DB2777"
            title={editingId ? "Edit campaign" : "New campaign"} subtitle="Saved as a draft until you activate it">
            {/* Live preview */}
            <div className="rounded-2xl overflow-hidden" style={box}>
              <p className="px-4 pt-3 text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--color-muted)" }}>Preview in chat</p>
              <div className="m-3 rounded-2xl overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
                {form.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.image_url} alt="" className="w-full h-28 object-cover" />
                )}
                <div className="p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] flex items-center gap-1" style={{ color: "var(--color-muted)" }}><Gift size={10} /> Offer from the manufacturer</p>
                  <p className="text-sm font-bold mt-1" style={{ color: "var(--color-text)" }}>{form.headline || "Your headline"}</p>
                  {form.body && <p className="text-xs mt-1" style={{ color: "var(--color-sub)" }}>{form.body}</p>}
                  <div className="flex gap-2 mt-2">
                    <span className="px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ background: "var(--scana-gradient)" }}>{form.cta_label || "Shop now"}</span>
                    {form.coupon_code && <span className="px-3 py-1.5 rounded-lg text-xs font-mono font-semibold" style={{ border: "1px dashed #DB2777", color: "#DB2777" }}>{form.coupon_code}</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-4 space-y-3" style={box}>
              <FieldLabel>The offer</FieldLabel>
              <select value={form.offer_type} onChange={(e) => setForm({ ...form, offer_type: e.target.value })} className={inputClass} style={inputStyle}>
                {OFFER_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Headline * — e.g. 20% off a new water filter" className={inputClass} style={inputStyle} maxLength={120} />
              <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={2} placeholder="One or two lines of detail" className={`${inputClass} resize-none`} style={inputStyle} />
              <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="Image URL (optional)" className={inputClass} style={inputStyle} />
              <div className="grid grid-cols-2 gap-2">
                <input value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} placeholder="Button text" className={inputClass} style={inputStyle} maxLength={40} />
                <input value={form.coupon_code} onChange={(e) => setForm({ ...form, coupon_code: e.target.value })} placeholder="Coupon code" className={inputClass} style={inputStyle} />
              </div>
              <input value={form.cta_url} onChange={(e) => setForm({ ...form, cta_url: e.target.value })} placeholder="Link to your store * — https://…" className={inputClass} style={inputStyle} />
              <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>Clicks get utm_source=scana tags, so sales appear in your store analytics.</p>
            </div>

            <div className="rounded-2xl p-4 space-y-3" style={box}>
              <FieldLabel>When to show it</FieldLabel>
              {MOMENTS.map((m) => (
                <label key={m.value} className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={form.moments.includes(m.value)} onChange={() => toggle("moments", m.value)} className="mt-1" />
                  <span><span className="block text-sm font-medium" style={{ color: "var(--color-text)" }}>{m.label}</span><span className="block text-[11px]" style={{ color: "var(--color-muted)" }}>{m.hint}</span></span>
                </label>
              ))}
            </div>

            <div className="rounded-2xl p-4 space-y-3" style={box}>
              <FieldLabel>Channels</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                {CHANNELS.map((ch) => {
                  const on = form.channels.includes(ch.value);
                  return (
                    <button key={ch.value} type="button" onClick={() => toggle("channels", ch.value)}
                      className="flex items-start gap-2 p-3 rounded-xl text-left cursor-pointer"
                      style={{ border: `1px solid ${on ? "#DB2777" : "var(--color-border)"}`, backgroundColor: on ? "#FDF2F8" : "var(--color-bg)" }}>
                      <ch.icon size={15} style={{ color: on ? "#DB2777" : "var(--color-muted)" }} className="mt-0.5" />
                      <span><span className="block text-sm font-medium" style={{ color: "var(--color-text)" }}>{ch.label}</span><span className="block text-[10px]" style={{ color: "var(--color-muted)" }}>{ch.hint}</span></span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl p-4 space-y-3" style={box}>
              <FieldLabel>Which products</FieldLabel>
              <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>Leave everything unticked to include all your products.</p>
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => {
                    const on = form.target_categories.includes(cat);
                    return (
                      <button key={cat} type="button" onClick={() => toggle("target_categories", cat)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                        style={{ background: on ? "var(--scana-gradient)" : "var(--color-bg)", color: on ? "#fff" : "var(--color-sub)", border: "1px solid var(--color-border)" }}>
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="max-h-40 overflow-y-auto space-y-1">
                {appliances.map((a) => (
                  <label key={a.id} className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: "var(--color-text)" }}>
                    <input type="checkbox" checked={form.target_appliance_ids.includes(a.id)} onChange={() => toggle("target_appliance_ids", a.id)} />
                    {a.name} <span className="text-xs" style={{ color: "var(--color-muted)" }}>{a.model}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-4 space-y-3" style={box}>
              <FieldLabel>Schedule</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs" style={{ color: "var(--color-sub)" }}>Starts<input type="date" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className={inputClass} style={inputStyle} /></label>
                <label className="text-xs" style={{ color: "var(--color-sub)" }}>Ends<input type="date" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className={inputClass} style={inputStyle} /></label>
              </div>
              <label className="text-xs block" style={{ color: "var(--color-sub)" }}>Priority (higher wins when offers overlap)
                <input type="number" min={0} max={100} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} className={inputClass} style={inputStyle} />
              </label>
            </div>

            {error && <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>}
            <button onClick={save} disabled={busy === "save" || !form.headline.trim() || !form.cta_url.trim() || !form.channels.length}
              className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-50" style={{ background: "var(--scana-gradient)" }}>
              {busy === "save" ? "Saving…" : editingId ? "Save changes" : "Save as draft"}
            </button>
          </Drawer>
        )}
      </AnimatePresence>

      {/* Send confirmation */}
      <AnimatePresence>
        {sendFor && (
          <Drawer open onClose={() => setSendFor(null)} icon={Send} color="#0891B2" title={`Send "${sendFor.campaign.name}"`} subtitle="Only to customers who opted in to offers">
            <div className="rounded-2xl p-4" style={box}>
              <p className="text-3xl font-bold" style={{ color: "var(--color-text)" }}>{sendFor.audience.total}</p>
              <p className="text-sm" style={{ color: "var(--color-sub)" }}>people will get one message each</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {Object.entries(sendFor.audience.by_channel ?? {}).map(([ch, n]) => (
                  <span key={ch} className="text-xs px-2.5 py-1 rounded-full capitalize" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-sub)" }}>{ch}: {String(n)}</span>
                ))}
              </div>
            </div>
            <div className="rounded-2xl p-4 text-xs space-y-1" style={{ backgroundColor: "#FFFBEB", color: "#92400E" }}>
              <p>• Each person gets it once, on their preferred channel (WhatsApp → push → email).</p>
              <p>• People who got an offer in the last {sendFor.audience.frequency_cap_days} days are skipped.</p>
              <p>• Every message includes an unsubscribe link (WhatsApp: reply STOP).</p>
            </div>
            <button onClick={confirmSend} disabled={busy === "send" || !sendFor.audience.total}
              className="w-full py-3 rounded-xl text-sm font-bold text-white disabled:opacity-50" style={{ background: "var(--scana-gradient)" }}>
              {busy === "send" ? "Queuing…" : sendFor.audience.total ? `Send to ${sendFor.audience.total}` : "Nobody to send to yet"}
            </button>
          </Drawer>
        )}
      </AnimatePresence>

      {/* Stats */}
      <AnimatePresence>
        {stats && (
          <Drawer open onClose={() => setStats(null)} icon={BarChart3} color="#6366F1" title={stats.campaign?.name ?? "Campaign"} subtitle="Last 30 days">
            {stats.loading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin" /></div> : (
              <>
                <div className="grid grid-cols-4 gap-2">
                  {[["Shown", stats.totals.impressions], ["Sent", stats.totals.sends], ["Clicks", stats.totals.clicks], ["CTR", stats.totals.ctr == null ? "—" : `${stats.totals.ctr}%`]].map(([l, v]) => (
                    <div key={l as string} className="rounded-xl p-3 text-center" style={box}>
                      <p className="text-lg font-bold" style={{ color: "var(--color-text)" }}>{v}</p>
                      <p className="text-[10px] uppercase" style={{ color: "var(--color-muted)" }}>{l}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl p-4" style={box}>
                  <FieldLabel>Daily</FieldLabel>
                  <div className="flex items-end gap-[2px] h-28">
                    {(() => {
                      const max = Math.max(1, ...stats.daily.map((d: any) => d.impressions + d.sends));
                      return stats.daily.map((d: any) => (
                        <div key={d.date} className="flex-1 flex flex-col justify-end h-full" title={`${d.date}: ${d.impressions + d.sends} views, ${d.clicks} clicks`}>
                          <div style={{ height: `${((d.impressions + d.sends - d.clicks) / max) * 100}%`, backgroundColor: "#C7D2FE" }} />
                          <div style={{ height: `${(d.clicks / max) * 100}%`, backgroundColor: "#DB2777" }} />
                        </div>
                      ));
                    })()}
                  </div>
                  <div className="flex gap-4 mt-2 text-[11px]" style={{ color: "var(--color-muted)" }}>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "#C7D2FE" }} /> Views</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "#DB2777" }} /> Clicks</span>
                  </div>
                </div>
                <div className="rounded-2xl p-4" style={box}>
                  <FieldLabel>By channel</FieldLabel>
                  {Object.keys(stats.by_channel ?? {}).length === 0 ? <p className="text-sm" style={{ color: "var(--color-muted)" }}>No activity yet.</p> : (
                    <ul className="space-y-1.5 text-sm">
                      {Object.entries(stats.by_channel).map(([ch, v]: [string, any]) => (
                        <li key={ch} className="flex justify-between capitalize" style={{ color: "var(--color-text)" }}>
                          <span>{ch}</span><span style={{ color: "var(--color-sub)" }}>{(v.impression ?? 0) + (v.send ?? 0)} views · {v.click ?? 0} clicks</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>Sales are tracked in your store analytics through the utm_source=scana link tags and coupon codes.</p>
              </>
            )}
          </Drawer>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Audience ────────────────────────────────────────────────────────────────

function AudienceTab() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api.engagement.subscribers().then((r) => setData(unwrap(r))).catch(() => setData(null)); }, []);
  if (!data) return <Panel padded={false}><LoadingRows /></Panel>;
  return (
    <div className="space-y-4">
      <StatGrid cols={4}>
        <StatTile icon={Users} label="Subscribed" value={data.total} color="#6366F1" hint={`${data.unsubscribed} unsubscribed`} />
        <StatTile icon={Gift} label="Accept offers" value={data.marketing} color="#DB2777" hint={data.total ? `${Math.round((data.marketing / data.total) * 100)}% of subscribers` : undefined} />
        <StatTile icon={BellRing} label="Reminders on" value={data.service} color="#059669" />
        <StatTile icon={MessageCircle} label="WhatsApp" value={data.channels.whatsapp} color="#0D9488" hint={`${data.channels.email} email · ${data.channels.push} push`} />
      </StatGrid>
      <Panel padded={false} title="Recent subscribers" subtitle="People join from the chat page after a fix, a warranty registration or a maintenance answer">
        {data.recent.length === 0 ? (
          <EmptyState icon={Users} title="No subscribers yet" body="Customers are offered reminders in the chat at good moments. Each one chooses their channels and whether they want offers." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr style={{ backgroundColor: "var(--color-bg)", borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }}>
                {["Customer", "Product", "Channels", "Reminders", "Offers", "Joined"].map((h) => <th key={h} className="text-left px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{h}</th>)}
              </tr></thead>
              <tbody>
                {data.recent.map((s: any) => (
                  <tr key={s.id} style={{ borderBottom: "1px solid var(--color-border)", opacity: s.unsubscribed ? 0.5 : 1 }}>
                    <td className="px-5 py-3" style={{ color: "var(--color-text)" }}>{s.name || s.email || s.phone || "Anonymous (push only)"}</td>
                    <td className="px-5 py-3 text-xs" style={{ color: "var(--color-sub)" }}>{s.appliance_name}</td>
                    <td className="px-5 py-3"><div className="flex gap-1.5" style={{ color: "var(--color-muted)" }}>{s.email && <Mail size={14} />}{s.phone && <MessageCircle size={14} />}{s.push && <BellRing size={14} />}</div></td>
                    <td className="px-5 py-3">{s.consent_service ? <CheckCircle2 size={15} color="#059669" /> : <XCircle size={15} color="#C8C8C2" />}</td>
                    <td className="px-5 py-3">{s.consent_marketing ? <CheckCircle2 size={15} color="#DB2777" /> : <XCircle size={15} color="#C8C8C2" />}</td>
                    <td className="px-5 py-3 text-xs whitespace-nowrap" style={{ color: "var(--color-muted)" }}>{when(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

// ── Messages (outbox) ───────────────────────────────────────────────────────

const JOB_STATUS: Record<string, { label: string; color: string; bg: string; icon: LucideIcon }> = {
  queued:  { label: "Queued",  color: "#4338CA", bg: "#EEF2FF", icon: Clock },
  sending: { label: "Sending", color: "#4338CA", bg: "#EEF2FF", icon: Loader2 },
  sent:    { label: "Sent",    color: "#047857", bg: "#D1FAE5", icon: CheckCircle2 },
  failed:  { label: "Failed",  color: "#B91C1C", bg: "#FEE2E2", icon: XCircle },
  skipped: { label: "Skipped", color: "#475569", bg: "#F1F5F9", icon: Info },
};
const KIND_LABEL: Record<string, string> = {
  maintenance_due: "Maintenance reminder", warranty_expiring: "Warranty ending", recall: "Recall alert", campaign: "Campaign", test: "Test",
};

function MessagesTab() {
  const [jobs, setJobs] = useState<any[] | null>(null);
  useEffect(() => {
    const load = () => api.engagement.notifications().then((r) => setJobs(unwrap<any[]>(r) ?? [])).catch(() => setJobs([]));
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <Panel padded={false} title="Messages" subtitle="Reminders are scheduled automatically every hour; campaigns when you press Send">
      {jobs === null ? <LoadingRows /> : jobs.length === 0 ? (
        <EmptyState icon={Send} title="No messages yet" body="Maintenance reminders, warranty alerts, recalls and campaign messages appear here as they go out." />
      ) : (
        <ul>
          {jobs.map((j) => {
            const st = JOB_STATUS[j.status] ?? JOB_STATUS.queued;
            const ch = CHANNELS.find((c) => c.value === j.channel);
            return (
              <li key={j.id} className="px-5 py-3 flex items-center gap-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                {ch && <ch.icon size={16} style={{ color: "var(--color-muted)" }} />}
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate" style={{ color: "var(--color-text)" }}>{j.title ?? KIND_LABEL[j.kind] ?? j.kind}</p>
                  <p className="text-[11px] truncate" style={{ color: "var(--color-muted)" }}>
                    {KIND_LABEL[j.kind] ?? j.kind} · {when(j.sent_at ?? j.created_at)}{j.error ? ` · ${j.error}` : ""}
                  </p>
                </div>
                <StatusPill label={st.label} color={st.color} bg={st.bg} icon={st.icon} />
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

// ── Channels ────────────────────────────────────────────────────────────────

function ChannelsTab() {
  const [status, setStatus] = useState<any>(null);
  const [to, setTo] = useState<Record<string, string>>({ email: "", whatsapp: "" });
  const [result, setResult] = useState<Record<string, { ok: boolean; error?: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:3001` : "")).replace(/\/$/, "");

  useEffect(() => { api.engagement.channels().then((r) => setStatus(unwrap(r))).catch(() => setStatus(null)); }, []);

  const test = async (channel: string) => {
    setBusy(channel);
    try {
      let push_subscription: Record<string, any> | undefined;
      if (channel === "push") {
        const r = await subscribeToPush();
        if (!r.subscription) { setResult((x) => ({ ...x, push: { ok: false, error: r.reason } })); return; }
        push_subscription = r.subscription;
      }
      const res = unwrap<any>(await api.engagement.test({ channel, to: to[channel], push_subscription }));
      setResult((x) => ({ ...x, [channel]: { ok: res.ok, error: res.error } }));
    } catch (e) {
      setResult((x) => ({ ...x, [channel]: { ok: false, error: e instanceof Error ? e.message : "Failed" } }));
    } finally {
      setBusy(null);
    }
  };

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  if (!status) return <Panel padded={false}><LoadingRows rows={3} /></Panel>;

  const cards = [
    { key: "email", label: status.email_provider === "mailersend" ? "Email · MailerSend" : status.email_provider === "sendgrid" ? "Email · SendGrid" : "Email", icon: Mail, ready: status.email, env: "MAILERSEND_API_TOKEN, FROM_EMAIL (on a domain verified in MailerSend)", input: "you@company.com" },
    { key: "push", label: "Browser push", icon: BellRing, ready: status.push, env: "VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT", input: null },
    { key: "whatsapp", label: "WhatsApp", icon: MessageCircle, ready: status.whatsapp, env: "WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID", input: "+91 98765 43210" },
  ];

  const templates = [
    { kind: "maintenance_due", category: "UTILITY", text: "Hi {{1}}, a quick reminder for your {{2}}: {{3}}" },
    { kind: "warranty_expiring", category: "UTILITY", text: "Hi {{1}}, an update about your {{2}}: {{3}}" },
    { kind: "recall", category: "UTILITY", text: "Important safety information for your {{2}}, {{1}}: {{3}}" },
    { kind: "campaign", category: "MARKETING", text: "Hi {{1}}, an offer for your {{2}}: {{3}}" },
    { kind: "repair_assigned", category: "UTILITY", text: "Hi {{1}}, a new repair job for {{2}} was assigned to you: {{3}}" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Panel key={c.key}>
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: c.ready ? "#D1FAE5" : "#F1F5F9" }}>
                <c.icon size={18} color={c.ready ? "#059669" : "#64748B"} />
              </span>
              <div className="flex-1">
                <p className="font-bold" style={{ color: "var(--color-text)" }}>{c.label}</p>
                <StatusPill label={c.ready ? "Ready" : "Not set up"} color={c.ready ? "#047857" : "#B45309"} bg={c.ready ? "#D1FAE5" : "#FEF3C7"} />
              </div>
            </div>
            {!c.ready && <p className="text-[11px] mt-3" style={{ color: "var(--color-muted)" }}>Set on the backend: <code>{c.env}</code></p>}
            <div className="flex gap-2 mt-3">
              {c.input && <input value={to[c.key] ?? ""} onChange={(e) => setTo({ ...to, [c.key]: e.target.value })} placeholder={c.input} className={inputClass} style={inputStyle} />}
              <button onClick={() => test(c.key)} disabled={!c.ready || busy === c.key || (c.input !== null && !to[c.key])} className={`${secondaryButton} shrink-0 disabled:opacity-50`} style={secondaryButtonStyle}>
                {busy === c.key ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Test
              </button>
            </div>
            {result[c.key] && (
              <p className="text-xs mt-2" style={{ color: result[c.key].ok ? "#047857" : "#B91C1C" }}>
                {result[c.key].ok ? "Sent — check your device." : result[c.key].error}
              </p>
            )}
          </Panel>
        ))}
      </div>

      <Panel title="WhatsApp setup (Meta Business)" subtitle="Do these once in Meta Business Suite → WhatsApp Manager">
        <ol className="space-y-2 text-sm list-decimal pl-5" style={{ color: "var(--color-sub)" }}>
          <li>Create a WhatsApp Business app and add a phone number. Copy the <b>Phone number ID</b> and a <b>permanent system-user token</b> into <code>WHATSAPP_PHONE_NUMBER_ID</code> and <code>WHATSAPP_TOKEN</code>.</li>
          <li>Create the five message templates below (language: English) and wait for approval. Names can be changed with <code>WHATSAPP_TEMPLATE_MAINTENANCE_DUE</code> etc.</li>
          <li>Under Webhooks, set the callback URL and a verify token (same value in <code>WHATSAPP_VERIFY_TOKEN</code>), and subscribe to <b>messages</b> so STOP replies unsubscribe people. Add the app secret as <code>WHATSAPP_APP_SECRET</code> to verify Meta&apos;s signature.</li>
        </ol>
        <div className="flex gap-2 mt-3">
          <code className="flex-1 text-xs px-3 py-2.5 rounded-xl break-all" style={{ backgroundColor: "var(--color-bg)", color: "var(--color-text)" }}>{apiBase}/api/engagement/whatsapp/webhook</code>
          <button onClick={() => copy(`${apiBase}/api/engagement/whatsapp/webhook`, "hook")} className={secondaryButton} style={secondaryButtonStyle}>
            {copied === "hook" ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
        <div className="grid md:grid-cols-2 gap-3 mt-4">
          {templates.map((t) => (
            <div key={t.kind} className="rounded-xl p-3" style={{ backgroundColor: "var(--color-bg)" }}>
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs font-semibold" style={{ color: "var(--color-text)" }}>{status.whatsapp_templates?.[t.kind]}</code>
                <StatusPill label={t.category} color={t.category === "MARKETING" ? "#BE185D" : "#4338CA"} bg={t.category === "MARKETING" ? "#FCE7F3" : "#EEF2FF"} />
              </div>
              <p className="text-xs mt-2" style={{ color: "var(--color-sub)" }}>{t.text}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] mt-3 flex items-start gap-1.5" style={{ color: "var(--color-muted)" }}>
          <AlertTriangle size={12} className="shrink-0 mt-0.5" />
          Variables: {"{{1}}"} customer name, {"{{2}}"} product, {"{{3}}"} message with link. Meta charges per conversation; marketing templates cost more than utility ones and need the customer&apos;s opt-in.
        </p>
      </Panel>

      <Panel title="Browser push setup">
        <p className="text-sm" style={{ color: "var(--color-sub)" }}>
          Generate keys once with <code>npx web-push generate-vapid-keys</code> and set <code>VAPID_PUBLIC_KEY</code>, <code>VAPID_PRIVATE_KEY</code> and
          <code> VAPID_SUBJECT</code> (e.g. mailto:support@scana.in). Works on Chrome, Edge, Firefox and Android; on iPhone only after the customer adds Scana to their home screen.
        </p>
      </Panel>
    </div>
  );
}
