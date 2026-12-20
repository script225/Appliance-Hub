"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ClipboardCheck, Send, CalendarClock, Package, Wrench, CheckCircle2, XCircle, Clock, MessageSquare,
  Upload, Image as ImageIcon, FileText, Film, Loader2, AlertTriangle, Info, ThumbsUp, ThumbsDown, Sparkles, UserRound,
} from "lucide-react";
import { api } from "@/lib/api-client";

const STEPS = [
  { key: "received", label: "Received" },
  { key: "sent_to_service", label: "With service team" },
  { key: "appointment_scheduled", label: "Visit / parts" },
  { key: "in_repair", label: "Repair" },
  { key: "resolved", label: "Resolved" },
];
const STEP_INDEX: Record<string, number> = {
  received: 0, sent_to_service: 1, awaiting_customer: 1, appointment_scheduled: 2, parts_ordered: 2, in_repair: 3, resolved: 4, closed: 4,
};
const EVENT_ICON: Record<string, typeof Clock> = {
  created: ClipboardCheck, sent: Send, status_changed: Clock, appointment: CalendarClock, part_update: Package,
  comment: MessageSquare, evidence_added: ImageIcon, details_updated: FileText, outcome: CheckCircle2,
};
const SOURCE_LABEL: Record<string, string> = {
  ai_chat: "From your chat", customer: "You", helpdesk: "Service team", technician: "Technician", scana: "Scana",
};

function unwrap<T>(res: unknown): T {
  const r = res as { data?: T };
  return (r?.data ?? res) as T;
}
const when = (v: string) => new Date(v).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function CasePage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [details, setDetails] = useState({ purchase_date: "", serial_number: "", prior_case_refs: "" });
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    try {
      const d = unwrap<any>(await api.journey.case(token));
      setData(d);
      setDetails({
        purchase_date: d.details.purchase_date ?? "", serial_number: d.details.serial_number ?? "",
        prior_case_refs: (d.details.prior_case_refs ?? []).join(", "),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "This case link is not valid");
    }
  }, [token]);

  useEffect(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, [load]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setMsg(null);
    try {
      await api.journey.addEvidence(token, Array.from(files).slice(0, 6));
      await load();
      setMsg("Added. The service team can see these files.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const saveDetails = async () => {
    setSaving(true);
    setMsg(null);
    try {
      setData(unwrap<any>(await api.journey.updateCase(token, details)));
      setMsg("Saved.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const confirm = async (fixed: boolean) => {
    setSaving(true);
    try { setData(unwrap<any>(await api.journey.confirmOutcome(token, fixed, note || undefined))); } finally { setSaving(false); }
  };

  if (error) {
    return (
      <main className="min-h-dvh flex items-center justify-center px-4" style={{ backgroundColor: "#F7F5FF" }}>
        <p className="text-sm rounded-2xl p-5" style={{ backgroundColor: "#FEF2F2", color: "#B91C1C" }}>{error}</p>
      </main>
    );
  }
  if (!data) {
    return <main className="min-h-dvh flex items-center justify-center" style={{ backgroundColor: "#F7F5FF" }}><Loader2 className="animate-spin" color="#6366F1" /></main>;
  }

  const stepIdx = STEP_INDEX[data.status] ?? 0;
  const cancelled = data.status === "cancelled";
  const card = { backgroundColor: "#FFFFFF", border: "1px solid #EDE9FE" } as const;
  const input = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
  const inputStyle = { border: "1px solid #EDE9FE", color: "#1E1B4B", backgroundColor: "#FAFAFF" } as const;

  return (
    <main className="min-h-dvh px-4 py-8" style={{ backgroundColor: "#F7F5FF", fontFamily: "var(--font-sans)" }}>
      <div className="max-w-xl mx-auto space-y-4">
        {/* Header */}
        <div className="rounded-3xl overflow-hidden" style={card}>
          <div className="p-5 flex gap-4" style={{ background: "linear-gradient(135deg,#EEF2FF,#FFFFFF 60%)" }}>
            {data.product?.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.product.image_url} alt="" className="w-16 h-16 rounded-2xl object-cover" />
            ) : <span className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ backgroundColor: "#E0E7FF" }}><Wrench size={24} color="#6366F1" /></span>}
            <div className="min-w-0">
              <p className="text-xs font-semibold" style={{ color: "#6366F1" }}>Case {data.reference}{data.helpdesk_ticket ? ` · Ticket ${data.helpdesk_ticket.id}` : ""}</p>
              <h1 className="text-lg font-bold" style={{ color: "#1E1B4B" }}>{data.product?.name ?? "Your appliance"}</h1>
              <p className="text-xs" style={{ color: "#5B5B7E" }}>{data.product?.model}</p>
            </div>
          </div>

          {/* Progress */}
          <div className="px-5 pt-4 pb-5">
            {cancelled ? (
              <p className="text-sm font-semibold flex items-center gap-2" style={{ color: "#475569" }}><XCircle size={16} /> This case was cancelled</p>
            ) : (
              <div className="flex items-center">
                {STEPS.map((s, i) => (
                  <div key={s.key} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold"
                        style={{ background: i <= stepIdx ? "var(--scana-gradient)" : "#F1F5F9", color: i <= stepIdx ? "#fff" : "#94A3B8" }}>
                        {i < stepIdx ? <CheckCircle2 size={14} /> : i + 1}
                      </span>
                      <span className="text-[9px] font-semibold text-center w-14 leading-tight" style={{ color: i <= stepIdx ? "#1E1B4B" : "#94A3B8" }}>{s.label}</span>
                    </div>
                    {i < STEPS.length - 1 && <span className="flex-1 h-0.5 mx-1 mb-5" style={{ backgroundColor: i < stepIdx ? "#A78BFA" : "#E2E8F0" }} />}
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 rounded-2xl p-4" style={{ backgroundColor: data.status === "awaiting_customer" ? "#FFFBEB" : "#F7F5FF" }}>
              <p className="text-sm font-bold" style={{ color: "#1E1B4B" }}>{data.status_label}</p>
              <p className="text-sm mt-0.5" style={{ color: "#5B5B7E" }}>{data.next_step}</p>
              <p className="text-[11px] mt-2" style={{ color: "#8A909E" }}>Last update {when(data.last_updated)}</p>
            </div>
            {data.stale_notice && (
              <p className="mt-3 text-xs flex items-start gap-1.5" style={{ color: "#92400E" }}><Info size={13} className="shrink-0 mt-0.5" /> {data.stale_notice}</p>
            )}
            {data.safety_flag && (
              <p className="mt-3 text-xs flex items-start gap-1.5 rounded-xl p-3" style={{ backgroundColor: "#FEF2F2", color: "#B91C1C" }}>
                <AlertTriangle size={13} className="shrink-0 mt-0.5" /> Please keep the appliance switched off until a technician has checked it.
              </p>
            )}
          </div>
        </div>

        {/* Outcome confirmation */}
        {data.can_confirm_outcome && data.customer_confirmed_fixed === null && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl p-5" style={card}>
            <p className="font-bold" style={{ color: "#1E1B4B" }}>Is your appliance working now?</p>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Optional — what happened?" className={`${input} mt-3 resize-none`} style={inputStyle} />
            <div className="flex gap-2 mt-3">
              <button onClick={() => confirm(true)} disabled={saving} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer" style={{ backgroundColor: "#059669" }}><ThumbsUp size={15} /> Yes, it works</button>
              <button onClick={() => confirm(false)} disabled={saving} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold cursor-pointer" style={{ border: "1px solid #FECACA", color: "#B91C1C" }}><ThumbsDown size={15} /> Still broken</button>
            </div>
          </motion.div>
        )}
        {data.customer_confirmed_fixed !== null && (
          <p className="text-sm text-center" style={{ color: data.customer_confirmed_fixed ? "#047857" : "#B91C1C" }}>
            {data.customer_confirmed_fixed ? "Thanks — glad it's working." : "Thanks for telling us. The service team can see this."}
          </p>
        )}

        {/* Evidence */}
        <div className="rounded-3xl p-5" style={card}>
          <p className="font-bold" style={{ color: "#1E1B4B" }}>Photos, video & receipt</p>
          <p className="text-xs mt-0.5" style={{ color: "#8A909E" }}>A photo of the problem, the model label and your purchase receipt help the team fix it on the first visit.</p>
          {data.evidence.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mt-3">
              {data.evidence.map((e: any) => (
                <a key={e.id} href={api.journey.evidenceUrl(token, e.id)} target="_blank" rel="noopener noreferrer"
                  className="aspect-square rounded-xl overflow-hidden flex items-center justify-center" style={{ backgroundColor: "#F1F5F9" }}>
                  {e.kind === "photo"
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={api.journey.evidenceUrl(token, e.id)} alt={e.name} className="w-full h-full object-cover" />
                    : <span className="flex flex-col items-center gap-1 text-[10px] px-1 text-center" style={{ color: "#5B5B7E" }}>
                        {e.kind === "video" ? <Film size={20} /> : <FileText size={20} />}{e.name}
                      </span>}
                </a>
              ))}
            </div>
          )}
          <label className="mt-3 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold cursor-pointer" style={{ border: "2px dashed #C7D2FE", color: "#6366F1" }}>
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {uploading ? "Uploading…" : "Add files"}
            <input type="file" multiple accept="image/*,video/*,application/pdf" className="hidden" onChange={(e) => upload(e.target.files)} />
          </label>
        </div>

        {/* Details */}
        <div className="rounded-3xl p-5 space-y-3" style={card}>
          <p className="font-bold" style={{ color: "#1E1B4B" }}>Purchase details</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs" style={{ color: "#5B5B7E" }}>Purchase date
              <input type="date" value={details.purchase_date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDetails({ ...details, purchase_date: e.target.value })} className={input} style={inputStyle} />
            </label>
            <label className="text-xs" style={{ color: "#5B5B7E" }}>Serial number
              <input value={details.serial_number} onChange={(e) => setDetails({ ...details, serial_number: e.target.value })} className={`${input} font-mono`} style={inputStyle} />
            </label>
          </div>
          <label className="text-xs block" style={{ color: "#5B5B7E" }}>Earlier case or ticket numbers for this problem
            <input value={details.prior_case_refs} onChange={(e) => setDetails({ ...details, prior_case_refs: e.target.value })} placeholder="Separate with commas" className={input} style={inputStyle} />
          </label>
          <button onClick={saveDetails} disabled={saving} className="w-full py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer disabled:opacity-60" style={{ background: "var(--scana-gradient)" }}>
            {saving ? "Saving…" : "Save details"}
          </button>
          {msg && <p className="text-xs text-center" style={{ color: "#5B5B7E" }}>{msg}</p>}
        </div>

        {/* Timeline */}
        <div className="rounded-3xl p-5" style={card}>
          <p className="font-bold mb-4" style={{ color: "#1E1B4B" }}>What has happened</p>
          <ol>
            {[...data.events].reverse().map((e: any, i: number, arr: any[]) => {
              const Icon = EVENT_ICON[e.type] ?? Sparkles;
              return (
                <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < arr.length - 1 && <span className="absolute left-4 top-9 bottom-0 w-px" style={{ backgroundColor: "#EDE9FE" }} />}
                  <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: "#EEF2FF" }}><Icon size={14} color="#6366F1" /></span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold" style={{ color: "#1E1B4B" }}>{e.title}</p>
                    {e.detail && <p className="text-sm mt-0.5" style={{ color: "#5B5B7E" }}>{e.detail}</p>}
                    <p className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: "#8A909E" }}>
                      <UserRound size={10} /> {SOURCE_LABEL[e.source] ?? e.source} · {when(e.occurred_at)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="text-[11px] mt-4" style={{ color: "#8A909E" }}>Only confirmed updates are shown. Appointment times and part dates come from the service team and their suppliers.</p>
        </div>
      </div>
    </main>
  );
}
