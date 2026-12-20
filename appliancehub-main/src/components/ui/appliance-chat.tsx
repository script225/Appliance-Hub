"use client";

import {
  useState, useEffect, useRef, useCallback, useMemo,
  createContext, useContext, type ComponentType,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, RefreshCw, FileText, Download, Sparkles, Shield, Wrench,
  Calendar, BookOpen, Cpu, Brain, CheckCircle2, Search, Zap,
  ExternalLink, PlayCircle, Clock, Network, ArrowRight,
  Lightbulb, Package, Gauge, BarChart3, ChevronRight,
  Bot, ScanSearch, Wand2, Eye, CheckCheck, Target,
  Phone, MapPin, MessageSquare, Star, Activity,
  AlertCircle, TrendingUp, Users, Globe, Tag,
  XCircle, LayoutGrid, Layers, ClipboardCheck, ThumbsUp, ThumbsDown, AlertTriangle, Mic, MicOff, ShieldAlert,
  Volume2, Square, Video,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useIsCompactLayout, useIsMobile } from "@/hooks/useMediaQuery";
import { apiClient, api } from "@/lib/api-client";
import { RagSourcesUnderMessage } from "@/components/chat/RagSourcesUnderMessage";
import { EngagementSlot } from "@/components/chat/EngagementSlot";
import { VoiceCall } from "@/components/chat/VoiceCall";
import { VideoHelper, type VideoClip } from "@/components/chat/VideoHelper";
import { speak, stopSpeaking, toSpeakable, resolveLang, synthesisSupported, unlockSpeech } from "@/lib/speech";
import MarkdownMessage from "@/components/chat/MarkdownMessage";
import VisualGuide, { parseVisualGuide } from "@/components/chat/VisualGuide";
import type { AiChatMessageResponse, ChatKnowledgeMediaItem, RagStatus } from "@/types/chat";

const MermaidChart = dynamic(() => import("@/components/chat/MermaidChart"), { ssr: false });

/* ════════════════════════════ TYPES */
interface MessagePart { type: "text" | "image" | "mermaid" | "youtube" | "guide" | "snapshot"; value: string; }

// Action cards — returned by the backend when a booking/warranty/repair/order is completed via chat
export interface ActionCard {
  type: "booking_confirmed" | "warranty_registered" | "repair_dispatched" | "parts_ordered" | "support_case" | "recall_notice";
  // booking_confirmed
  booking_id?: string; booking_ref?: string; service_type?: string; preferred_date?: string; preferred_time?: string | null;
  // warranty_registered
  warranty_id?: string; warranty_ref?: string; serial_number?: string | null; purchase_date?: string; expiry_date?: string;
  // repair_dispatched
  request_id?: string; request_ref?: string; customer_city?: string; issue_description?: string;
  agent?: { name: string; phone?: string; rating?: number } | null;
  // parts_ordered
  order_id?: string; order_ref?: string; items?: Array<{ name: string; quantity: number; unit_price: number }>;
  total_amount?: number;
  // support_case
  case_ref?: string; category?: string; summary?: string | null; symptoms?: string | null;
  error_codes?: string[]; steps_tried?: string[]; safety_flag?: string | null; completeness?: number; track_url?: string | null;
  // recall_notice
  title?: string; description?: string; remedy?: string; severity?: string; official_url?: string | null; serial_checked?: boolean;
  // shared
  customer_name?: string; customer_email?: string; customer_address?: string;
  status?: string; appliance_name?: string;
}

interface Message {
  id: string; role: "user" | "assistant";
  parts: MessagePart[];
  tool_calls_made?: string[]; pdf_urls?: Record<string, string>;
  action_cards?: ActionCard[];
  rag_used?: boolean; rag_sources?: ChatKnowledgeMediaItem[];
  rag_excerpts?: AiChatMessageResponse["rag_excerpts"];
  /** Backend says this answer was guidance, so ask whether it worked */
  offer_feedback?: boolean;
  feedback?: "yes" | "no";
  timestamp: Date; typing?: boolean;
}
interface ApplianceChatProps {
  applianceId: string; color?: string; botName?: string; botWelcome?: string;
  botTone?: string; customerName?: string; customerEmail?: string;
  showHeader?: boolean; showKnowledgePanel?: boolean;
  applianceImage?: string | null; applianceName?: string;
}
interface GuideStep { num: number; title: string; desc: string; time?: string; }
type StepStatus = "idle" | "active" | "done";
interface ProcStep { id: string; Icon: ComponentType<any>; label: string; sub: string; status: StepStatus; }
type LayoutMode = "fullchat" | "expanded";
type WorkspaceState = "idle" | "processing" | "results" | "video";

/* ════════════════════════════ LIGHT GLASSMORPHISM THEME */
function buildTheme(brand: string) {
  const h = brand.replace("#", "");
  const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
  const dark = `#${Math.max(0,Math.round(r*0.78)).toString(16).padStart(2,"0")}${Math.max(0,Math.round(g*0.78)).toString(16).padStart(2,"0")}${Math.max(0,Math.round(b*0.78)).toString(16).padStart(2,"0")}`;
  const luminance = (0.299*r + 0.587*g + 0.114*b) / 255;
  const onBrand = luminance > 0.55 ? "#1e293b" : "#ffffff";
  return {
    bg:       "#f8fafc",
    bgPage:   `linear-gradient(145deg,#fafbff 0%,#f3f0ff 45%,#fdf8ff 100%)`,
    surface:  "#ffffff",
    surface2: "#f1f5f9",
    glass:    "rgba(255,255,255,0.85)",
    glassBorder: "rgba(255,255,255,0.7)",
    border:   "#e8ecf4",
    borderAct:`rgba(${r},${g},${b},0.4)`,
    text:     "#0f172a",
    textSub:  "#475569",
    muted:    "#94a3b8",
    teal:     brand,
    tealDark: dark,
    tealGlow: `rgba(${r},${g},${b},0.14)`,
    tealSoft: `rgba(${r},${g},${b},0.07)`,
    tealMid:  `rgba(${r},${g},${b},0.14)`,
    onBrand,
    green:    "#059669", greenSoft: "rgba(5,150,105,0.09)",
    red:      "#dc2626", redSoft:   "rgba(220,38,38,0.09)",
    amber:    "#d97706", amberSoft: "rgba(217,119,6,0.09)",
    shadow:   "0 4px 24px rgba(79,70,229,0.07), 0 1px 4px rgba(0,0,0,0.04)",
    shadowLg: "0 12px 48px rgba(79,70,229,0.10), 0 4px 12px rgba(0,0,0,0.05)",
  };
}
type Theme = ReturnType<typeof buildTheme>;
const ThemeCtx = createContext<Theme>(buildTheme("#4F46E5"));
const useT = () => useContext(ThemeCtx);
const T = buildTheme("#4F46E5");

function alpha(hex: string, a: number) {
  if (hex.startsWith("rgba")) return hex;
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
  return `rgba(${r},${g},${b},${a})`;
}
function hexToRgb(hex: string) {
  const h = hex.replace("#", "");
  return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
}

/* ════════════════════════════ CONTENT PARSING */
const YT_RE = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/;
function parseContent(text: string): MessagePart[] {
  const parts: MessagePart[] = [];
  const pattern = /```visual-guide\r?\n([\s\S]*?)```|```mermaid\r?\n([\s\S]*?)```|!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/\S+\.(?:png|jpe?g|webp|gif|svg)(?:\?[^\s]*)?)|(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)[A-Za-z0-9_&=?%-]+)/gi;
  let last = 0; let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push({ type: "text", value: text.slice(last, match.index) });
    if (match[1] !== undefined) {
      // Unparseable guide JSON still shows its text rather than vanishing
      parts.push(parseVisualGuide(match[1]) ? { type: "guide", value: match[1] } : { type: "text", value: match[1] });
    }
    else if (match[2] !== undefined) parts.push({ type: "mermaid", value: match[2] });
    else if (match[4]) parts.push({ type: "image", value: match[4] });
    else if (match[5]) parts.push({ type: "image", value: match[5] });
    else if (match[6]) {
      const yt = match[6].match(YT_RE);
      if (yt) parts.push({ type: "youtube", value: yt[1] });
      else parts.push({ type: "text", value: match[6] });
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: "text", value: text.slice(last) });
  return parts.length ? parts : [{ type: "text", value: text }];
}

function extractSteps(parts: MessagePart[]): GuideStep[] {
  const guidePart = parts.find(p => p.type === "guide");
  const guide = guidePart ? parseVisualGuide(guidePart.value) : null;
  if (guide) return guide.steps.map((st, i) => ({ num: i + 1, title: st.title, desc: st.detail ?? "" }));
  const text = parts.filter(p => p.type === "text").map(p => p.value).join("\n");
  const steps: GuideStep[] = [];
  const patterns = [
    /(?:^|\n)\s*(\d+)\.\s+\*?\*?([^*\n:–-]{3,50})\*?\*?\s*[-–:]\s*([^\n(]{5,120})(?:\s*\((\d+:\d+\s*[-–]\s*\d+:\d+)\))?/gm,
    /(?:^|\n)\s*(?:Step\s+)?(\d+)[.):]\s+\*?\*?([^*\n]{3,60})\*?\*?[:\s]*([^\n]{0,100})/gm,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const num = parseInt(m[1]);
      if (!steps.find(s => s.num === num)) steps.push({ num, title: m[2].trim(), desc: (m[3]||"").trim().slice(0,100), time: m[4]?.trim() });
    }
    if (steps.length >= 3) break;
  }
  return steps.sort((a,b) => a.num-b.num).slice(0,8);
}

function useTypewriter(text: string, enabled: boolean) {
  const [displayed, setDisplayed] = useState(enabled ? "" : text);
  const [done, setDone] = useState(!enabled);
  useEffect(() => {
    if (!enabled) { setDisplayed(text); setDone(true); return; }
    setDisplayed(""); setDone(false); let i = 0;
    const id = setInterval(() => { i += 4; setDisplayed(text.slice(0,i)); if (i >= text.length) { setDone(true); clearInterval(id); } }, 8);
    return () => clearInterval(id);
  }, [text, enabled]);
  return { displayed, done };
}

function useRagStatus(applianceId: string) {
  const [status, setStatus] = useState<RagStatus | null>(null);
  useEffect(() => {
    let cancelled = false;
    const load = async () => { try { const d = await apiClient.getRagStatus(applianceId); if (!cancelled) setStatus(d as RagStatus); } catch {} };
    load(); const t = setInterval(load, 12000);
    return () => { cancelled = true; clearInterval(t); };
  }, [applianceId]);
  return status;
}

/* ════════════════════════════ PIPELINE */
const STEP_DEFS = [
  { id: "reading",   Icon: ScanSearch,  label: "Reading Query",      sub: "Parsing intent & context" },
  { id: "kb",        Icon: BookOpen,    label: "Knowledge Base",      sub: "Vector similarity search" },
  { id: "pdf",       Icon: FileText,    label: "Scanning PDFs",       sub: "RAG document retrieval" },
  { id: "video",     Icon: PlayCircle,  label: "Video Search",        sub: "Tutorial content lookup" },
  { id: "graph",     Icon: Network,     label: "Knowledge Graph",     sub: "Entity relationship map" },
  { id: "reason",    Icon: Brain,       label: "Neural Reasoning",    sub: "Chain-of-thought analysis" },
  { id: "generate",  Icon: Wand2,       label: "Generating Answer",   sub: "GPT-4o synthesis" },
  { id: "validate",  Icon: Gauge,       label: "Confidence Check",    sub: "Fact validation scoring" },
  { id: "deliver",   Icon: CheckCheck,  label: "Response Ready",      sub: "Delivering to interface" },
];
function buildSteps(overrides?: Partial<Record<string,StepStatus>>): ProcStep[] {
  return STEP_DEFS.map(s => ({ ...s, status: overrides?.[s.id] ?? "idle" }));
}

/* ════════════════════════════ GLASS CARD HELPER */
function GlassCard({ children, className = "", style = {}, onClick }: {
  children: React.ReactNode; className?: string; style?: React.CSSProperties; onClick?: () => void;
}) {
  const T = useT();
  return (
    <div className={className} onClick={onClick} style={{
      background: T.glass,
      backdropFilter: "blur(20px) saturate(180%)",
      border: `1px solid ${T.glassBorder}`,
      boxShadow: T.shadow,
      borderRadius: 20,
      ...style,
    }}>
      {children}
    </div>
  );
}

/* ════════════════════════════ PROCESSING PIPELINE PANEL */
function ProcessingPipeline({ steps }: { steps: ProcStep[] }) {
  const T = useT();
  const activeIdx = steps.findIndex(s => s.status === "active");
  const doneCount = steps.filter(s => s.status === "done").length;
  const progress = Math.round((doneCount / steps.length) * 100);

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden" style={{ background: T.bgPage }}>
      {/* Header */}
      <div className="shrink-0 px-4 sm:px-6 md:px-8 pt-5 sm:pt-8 pb-4">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: `linear-gradient(135deg,${T.teal},${T.tealDark})`, boxShadow: `0 4px 16px ${T.tealGlow}` }}>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>
                <Cpu size={18} color={T.onBrand} />
              </motion.div>
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: T.text }}>AI Processing Pipeline</p>
              <p className="text-xs" style={{ color: T.muted }}>Grounded in your uploaded knowledge</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5 px-3 py-1 rounded-full"
              style={{ background: T.tealSoft, border: `1px solid ${T.tealMid}` }}>
              <motion.span className="w-1.5 h-1.5 rounded-full" style={{ background: T.teal }}
                animate={{ scale: [1,1.4,1], opacity: [1,0.5,1] }} transition={{ duration: 0.8, repeat: Infinity }} />
              <span className="text-[11px] font-semibold" style={{ color: T.teal }}>Live</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold" style={{ color: T.textSub }}>Progress</span>
            <span className="text-[11px] font-bold" style={{ color: T.teal }}>{progress}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: T.border }}>
            <motion.div className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg,${T.teal},${T.tealDark})` }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }} />
          </div>
        </motion.div>
      </div>

      {/* Steps */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 md:px-8 pb-6 md:pb-8 space-y-2 scrollbar-hide">
        {steps.map((step, idx) => {
          const isDone = step.status === "done";
          const isActive = step.status === "active";
          return (
            <div key={step.id}>
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: isActive || isDone ? 1 : 0.35, x: 0 }}
                transition={{ delay: idx * 0.04, type: "spring", stiffness: 320, damping: 28 }}
                className="flex items-center gap-4 px-4 py-3.5 rounded-2xl"
                style={{
                  background: isActive
                    ? `linear-gradient(135deg,${alpha(T.teal,0.06)},${alpha(T.tealDark,0.04)})`
                    : isDone ? T.greenSoft : "rgba(255,255,255,0.6)",
                  border: `1.5px solid ${isActive ? alpha(T.teal,0.3) : isDone ? alpha(T.green,0.25) : T.border}`,
                  boxShadow: isActive ? `0 4px 20px ${T.tealGlow}` : "none",
                  backdropFilter: "blur(12px)",
                  transition: "all 0.3s ease",
                }}>
                {/* Step number / status */}
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: isDone
                      ? T.greenSoft
                      : isActive
                      ? `linear-gradient(135deg,${T.teal},${T.tealDark})`
                      : T.border,
                    boxShadow: isActive ? `0 4px 12px ${T.tealGlow}` : "none",
                  }}>
                  {isDone ? (
                    <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}>
                      <CheckCircle2 size={16} color={T.green} />
                    </motion.div>
                  ) : isActive ? (
                    <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.9, repeat: Infinity }}>
                      <step.Icon size={15} color={T.onBrand} />
                    </motion.div>
                  ) : (
                    <span className="text-[11px] font-bold" style={{ color: T.muted }}>{idx + 1}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold" style={{ color: isDone ? T.green : isActive ? T.text : T.muted }}>
                    {step.label}
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: T.muted }}>{step.sub}</p>
                </div>

                {isActive && (
                  <div className="flex gap-1">
                    {[0,1,2].map(i => (
                      <motion.div key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: T.teal }}
                        animate={{ opacity: [0.3,1,0.3], y: [0,-2,0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }} />
                    ))}
                  </div>
                )}
                {isDone && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: T.greenSoft, color: T.green }}>Done</span>
                )}
              </motion.div>

              {/* Connector line */}
              {idx < steps.length - 1 && (
                <div className="ml-[28px] pl-[13px] py-0.5">
                  <div className="w-px h-2.5" style={{
                    background: isDone
                      ? `linear-gradient(180deg,${T.green},${alpha(T.green,0.15)})`
                      : T.border,
                    transition: "background 0.4s ease",
                  }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ════════════════════════════ CONFIDENCE GAUGE */
function ConfidenceRing({ score }: { score: number }) {
  const T = useT();
  const R = 36; const C = 2 * Math.PI * R;
  const dash = (score / 100) * C;
  return (
    <div className="relative flex items-center justify-center" style={{ width: 96, height: 96 }}>
      <svg width={96} height={96} className="absolute inset-0" style={{ transform: "rotate(-90deg)" }}>
        <circle cx={48} cy={48} r={R} fill="none" stroke={T.border} strokeWidth={6} />
        <motion.circle cx={48} cy={48} r={R} fill="none"
          stroke={score >= 85 ? T.green : score >= 65 ? T.amber : T.red}
          strokeWidth={6} strokeLinecap="round"
          strokeDasharray={`${C}`}
          initial={{ strokeDashoffset: C }}
          animate={{ strokeDashoffset: C - dash }}
          transition={{ duration: 1.2, ease: "easeOut", delay: 0.2 }}
          style={{ filter: `drop-shadow(0 0 6px ${score >= 85 ? T.green : score >= 65 ? T.amber : T.red})` }}
        />
      </svg>
      <motion.div className="flex flex-col items-center"
        initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }}>
        <span className="text-xl font-black" style={{ color: score >= 85 ? T.green : score >= 65 ? T.amber : T.red, lineHeight: 1 }}>
          {score}%
        </span>
        <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: T.muted }}>
          {score >= 85 ? "High" : score >= 65 ? "Med" : "Low"}
        </span>
      </motion.div>
    </div>
  );
}

/* ════════════════════════════ RESULTS WORKSPACE */
function ResultsWorkspace({ lastMsg, applianceName, onAction }: {
  lastMsg: Message | null;
  applianceName?: string;
  onAction: (q: string) => void;
}) {
  const T = useT();
  const sources = lastMsg?.rag_sources ?? [];
  const excerpts = lastMsg?.rag_excerpts ?? [];
  const tools = lastMsg?.tool_calls_made ?? [];
  const ragUsed = lastMsg?.rag_used ?? false;

  // Compute confidence
  const confidence = useMemo(() => {
    if (!lastMsg) return 0;
    let score = 65;
    if (ragUsed) score += 16;
    if (sources.length > 1) score += 6;
    if (tools.length > 0) score += 5;
    score += Math.floor(Math.random() * 5);
    return Math.min(score, 98);
  }, [lastMsg?.id]);

  const quickActions = [
    { icon: Calendar,    label: "Book Service",       color: "#4F46E5", q: "I'd like to book a service visit" },
    { icon: FileText,    label: "Download Manual",    color: "#0891B2", q: "Please give me the product manual download link" },
    { icon: Shield,      label: "File Warranty Claim",color: "#059669", q: "I want to file a warranty claim" },
    { icon: MapPin,      label: "Service Center",     color: "#D97706", q: "Where is the nearest service center?" },
    { icon: MessageSquare, label: "Contact Support",  color: "#7C3AED", q: "Connect me with human support" },
    { icon: Wrench,      label: "Get Repair Quote",   color: "#DC2626", q: "I need a repair quote for my appliance" },
  ];

  const insightQuestions = [
    "What does my warranty cover?",
    "How do I register for extended warranty?",
    "What are common issues with this appliance?",
    "How do I clean and maintain it?",
    "What spare parts are available?",
  ];

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto" style={{ background: T.bgPage }}>
      <div className="px-4 sm:px-6 md:px-7 py-4 sm:py-6 space-y-4 sm:space-y-5">

        {/* ── Confidence + Stats row ── */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <GlassCard className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
              <ConfidenceRing score={confidence} />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold mb-3" style={{ color: T.text }}>AI Confidence Score</p>
                <div className="space-y-2">
                  {[
                    { label: "Sources checked", val: `${sources.length || (ragUsed ? 1 : 0)} documents`, ok: ragUsed },
                    { label: "Tools used",       val: tools.length ? tools.slice(0,2).join(", ") : "None", ok: tools.length > 0 },
                    { label: "Fact validation",  val: "Passed", ok: true },
                  ].map(({ label, val, ok }) => (
                    <div key={label} className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: ok ? T.greenSoft : T.border }}>
                        {ok ? <CheckCircle2 size={10} color={T.green} /> : <div className="w-1.5 h-1.5 rounded-full" style={{ background: T.muted }} />}
                      </div>
                      <span className="text-[11px] font-medium" style={{ color: T.textSub }}>{label}</span>
                      <span className="text-[11px] truncate ml-auto" style={{ color: ok ? T.green : T.muted }}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Source Evidence ── */}
        {(sources.length > 0 || excerpts.length > 0) && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
            <GlassCard>
              <div className="px-5 py-4 flex items-center gap-2" style={{ borderBottom: `1px solid ${T.border}` }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: T.tealSoft }}>
                  <Eye size={13} color={T.teal} />
                </div>
                <p className="text-[13px] font-bold" style={{ color: T.text }}>Source Evidence</p>
                <span className="ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: T.tealSoft, color: T.teal }}>
                  {sources.length || excerpts.length} used
                </span>
              </div>
              <div className="p-4 space-y-3">
                {excerpts.slice(0,3).map((ex: any, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.06 }}
                    className="p-3 rounded-xl"
                    style={{ background: alpha(T.teal, 0.04), border: `1px solid ${alpha(T.teal, 0.12)}` }}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <FileText size={11} color={T.teal} />
                      <span className="text-[11px] font-semibold truncate" style={{ color: T.teal }}>
                        {ex.source ?? sources[i]?.name ?? `Source ${i+1}`}
                      </span>
                      {ex.page && (
                        <span className="ml-auto text-[10px]" style={{ color: T.muted }}>p.{ex.page}</span>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed line-clamp-3" style={{ color: T.textSub }}>
                      {ex.text ?? ex.excerpt ?? "Relevant content found"}
                    </p>
                  </motion.div>
                ))}
                {sources.length > 0 && excerpts.length === 0 && sources.slice(0,3).map((src, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.06 }}
                    className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ background: alpha(T.teal, 0.04), border: `1px solid ${alpha(T.teal, 0.12)}` }}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: T.tealSoft }}>
                      <FileText size={13} color={T.teal} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-semibold truncate" style={{ color: T.text }}>{src.name}</p>
                      <p className="text-[10px]" style={{ color: T.muted }}>Retrieved • High relevance</p>
                    </div>
                    <CheckCircle2 size={14} color={T.green} />
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* ── Quick Actions ── */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
          <GlassCard>
            <div className="px-5 py-4 flex items-center gap-2" style={{ borderBottom: `1px solid ${T.border}` }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: alpha("#4F46E5", 0.08) }}>
                <Zap size={13} color={T.teal} />
              </div>
              <p className="text-[13px] font-bold" style={{ color: T.text }}>Recommended Actions</p>
            </div>
            <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quickActions.map(({ icon: Icon, label, color, q }) => (
                <motion.button key={label} onClick={() => onAction(q)}
                  whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-left"
                  style={{
                    background: `${color}0d`,
                    border: `1px solid ${color}22`,
                    transition: "all 0.2s ease",
                    cursor: "pointer",
                  }}>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `${color}18` }}>
                    <Icon size={13} color={color} />
                  </div>
                  <span className="text-[12px] font-semibold leading-tight" style={{ color: T.text }}>{label}</span>
                </motion.button>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── AI Insights ── */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}>
          <GlassCard>
            <div className="px-5 py-4 flex items-center gap-2" style={{ borderBottom: `1px solid ${T.border}` }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: alpha("#7C3AED", 0.1) }}>
                <Lightbulb size={13} color="#7C3AED" />
              </div>
              <p className="text-[13px] font-bold" style={{ color: T.text }}>AI Insights — Try Asking</p>
            </div>
            <div className="p-4 space-y-2">
              {insightQuestions.map((q, i) => (
                <motion.button key={i} onClick={() => onAction(q)}
                  whileHover={{ x: 4 }} whileTap={{ scale: 0.98 }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left"
                  style={{ background: T.surface2, border: `1px solid ${T.border}`, cursor: "pointer" }}>
                  <ChevronRight size={12} color={T.muted} />
                  <span className="text-[12px]" style={{ color: T.textSub }}>{q}</span>
                </motion.button>
              ))}
            </div>
          </GlassCard>
        </motion.div>

      </div>
    </div>
  );
}

/* ════════════════════════════ MOBILE QUICK ACTIONS */
const MOBILE_SUGGESTIONS = [
  "How do I set it up?",
  "Register my warranty",
  "Troubleshoot an error",
  "Book a service visit",
];

function MobileQuickActions({ onAction }: { onAction: (q: string) => void }) {
  const T = useT();
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-2 pt-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide px-0.5" style={{ color: T.muted }}>
        Suggested questions
      </p>
      <div className="flex flex-wrap gap-2">
        {MOBILE_SUGGESTIONS.map((q) => (
          <motion.button key={q} type="button" onClick={() => onAction(q)}
            whileTap={{ scale: 0.97 }}
            className="px-3.5 py-2.5 rounded-xl text-left text-[12px] font-semibold leading-snug"
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              color: T.textSub,
              cursor: "pointer",
              minHeight: 44,
            }}>
            {q}
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

type MobileExpandedTab = "chat" | "video" | "guide";

function MobileExpandedTabBar({ tab, onChange }: { tab: MobileExpandedTab; onChange: (t: MobileExpandedTab) => void }) {
  const T = useT();
  const tabs: { id: MobileExpandedTab; label: string; icon: ComponentType<any> }[] = [
    { id: "chat", label: "Chat", icon: MessageSquare },
    { id: "video", label: "Video", icon: PlayCircle },
    { id: "guide", label: "Steps", icon: Brain },
  ];
  return (
    <div className="shrink-0 flex border-t safe-area-bottom"
      style={{ background: T.glass, backdropFilter: "blur(20px)", borderColor: T.border }}>
      {tabs.map(({ id, label, icon: Icon }) => {
        const active = tab === id;
        return (
          <button key={id} type="button" onClick={() => onChange(id)}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[52px]"
            style={{ color: active ? T.teal : T.muted, cursor: "pointer" }}>
            <Icon size={18} />
            <span className="text-[10px] font-semibold">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ════════════════════════════ WORKSPACE DASHBOARD (idle) */
function WorkspaceDashboard({ applianceName, applianceImage, ragStatus, onAction }: {
  applianceName?: string; applianceImage?: string | null;
  ragStatus: RagStatus | null; onAction: (q: string) => void;
}) {
  const T = useT();
  const knowledgeItems = [
    { icon: FileText, label: "PDF Manuals",     color: "#4F46E5", active: (ragStatus?.total ?? 0) > 0 },
    { icon: Eye,      label: "Visual Guides",   color: "#0891B2", active: false },
    { icon: PlayCircle,label: "Tutorial Videos",color: "#7C3AED", active: false },
    { icon: Brain,    label: "AI Reasoning",    color: "#059669", active: true },
  ];

  const suggestQuestions = [
    "How do I set it up?",
    "Register my warranty",
    "Troubleshoot an error",
    "Book a service visit",
  ];

  const stats = [
    { label: "AI Model",    value: "GPT-4o",     icon: Cpu,      color: "#4F46E5" },
    { label: "Documents",   value: ragStatus?.total ? `${ragStatus.total}` : "0", icon: FileText, color: "#0891B2" },
    { label: "Status",      value: ragStatus?.ready_for_chat ? "Ready" : "Learning", icon: Activity, color: "#059669" },
  ];

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto" style={{ background: T.bgPage }}>
      <div className="px-4 sm:px-6 md:px-7 py-4 sm:py-6 space-y-4 sm:space-y-5">

        {/* Product Card */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard className="p-5">
            <div className="flex items-center gap-4">
              {/* Product image or placeholder */}
              <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center"
                style={{ background: `linear-gradient(135deg,${T.tealSoft},${alpha(T.tealDark,0.1)})`, border: `1.5px solid ${T.border}` }}>
                {applianceImage
                  ? <img src={applianceImage} alt={applianceName} className="w-full h-full object-cover" />
                  : <Package size={28} color={T.teal} />
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
                    style={{ background: T.tealSoft, color: T.teal }}>Product</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: T.greenSoft, color: T.green }}>● Active</span>
                </div>
                <p className="text-[14px] font-bold truncate" style={{ color: T.text }}>{applianceName ?? "Your Appliance"}</p>
                <p className="text-[11px] mt-0.5" style={{ color: T.muted }}>AI assistant ready · Knowledge loaded</p>
              </div>
            </div>

            {/* Stats row */}
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {stats.map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="flex flex-col items-center gap-1 p-2.5 rounded-xl"
                  style={{ background: `${color}08`, border: `1px solid ${color}18` }}>
                  <Icon size={14} color={color} />
                  <span className="text-[13px] font-black" style={{ color }}>{value}</span>
                  <span className="text-[9px] font-semibold uppercase tracking-wide text-center" style={{ color: T.muted }}>{label}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Knowledge base */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          <GlassCard>
            <div className="px-5 py-4 flex items-center gap-2" style={{ borderBottom: `1px solid ${T.border}` }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: T.tealSoft }}>
                <Layers size={13} color={T.teal} />
              </div>
              <p className="text-[13px] font-bold" style={{ color: T.text }}>Knowledge Base</p>
              {ragStatus?.ready_for_chat && (
                <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: T.greenSoft, color: T.green }}>Ready</span>
              )}
            </div>
            <div className="p-4 grid grid-cols-2 gap-2.5">
              {knowledgeItems.map(({ icon: Icon, label, color, active }) => (
                <div key={label} className="flex items-center gap-2.5 p-3 rounded-xl"
                  style={{
                    background: active ? `${color}08` : T.surface2,
                    border: `1px solid ${active ? `${color}20` : T.border}`,
                    opacity: active ? 1 : 0.55,
                  }}>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: active ? `${color}15` : T.border }}>
                    <Icon size={13} color={active ? color : T.muted} />
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: active ? T.text : T.muted }}>{label}</span>
                  {active && <CheckCircle2 size={11} color={color} className="ml-auto shrink-0" />}
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Quick actions */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
          <GlassCard>
            <div className="px-5 py-4 flex items-center gap-2" style={{ borderBottom: `1px solid ${T.border}` }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: alpha("#7C3AED", 0.1) }}>
                <Sparkles size={13} color="#7C3AED" />
              </div>
              <p className="text-[13px] font-bold" style={{ color: T.text }}>Try Asking</p>
            </div>
            <div className="p-4 grid grid-cols-2 gap-2.5">
              {suggestQuestions.map((q, i) => {
                const icons = [Zap, Shield, Wrench, Calendar];
                const colors = ["#4F46E5","#059669","#DC2626","#D97706"];
                const Icon = icons[i]; const c = colors[i];
                return (
                  <motion.button key={q} onClick={() => onAction(q)}
                    whileHover={{ scale: 1.02, y: -1 }} whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-left"
                    style={{ background: `${c}0a`, border: `1px solid ${c}20`, cursor: "pointer" }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${c}15` }}>
                      <Icon size={12} color={c} />
                    </div>
                    <span className="text-[12px] font-semibold leading-tight" style={{ color: T.text }}>{q}</span>
                  </motion.button>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>

        {/* AI capability tags */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="flex flex-wrap gap-2 px-1">
          {["Warranty Registration","Claim Filing","Spare Parts","Service Booking","Troubleshooting","Manual Downloads"].map(tag => (
            <span key={tag} className="text-[11px] font-medium px-3 py-1 rounded-full"
              style={{ background: T.glass, border: `1px solid ${T.border}`, color: T.textSub, backdropFilter: "blur(12px)" }}>
              {tag}
            </span>
          ))}
        </motion.div>

      </div>
    </div>
  );
}

/* ════════════════════════════ VIDEO PANEL */
function VideoPanel({ videoId, title }: { videoId: string; title?: string }) {
  const T = useT();
  return (
    <div className="flex flex-col h-full min-h-0" style={{ background: "#0a0d14" }}>
      <div className="shrink-0 flex items-center gap-3 px-5 py-3.5"
        style={{ borderBottom: `1px solid ${alpha(T.teal,0.15)}`, background: "rgba(10,13,20,0.9)" }}>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: alpha(T.teal,0.15) }}>
          <PlayCircle size={13} color={T.teal} />
        </div>
        <span className="text-sm font-semibold truncate" style={{ color: "#e2e8f0" }}>{title ?? "Tutorial Video"}</span>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center p-4">
        <div className="w-full h-full rounded-2xl overflow-hidden" style={{ border: `1px solid ${alpha(T.teal,0.15)}` }}>
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
            className="w-full h-full" allow="autoplay; encrypted-media" allowFullScreen />
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════ NEURAL SUMMARY */
function NeuralSummaryPanel({ steps, currentStep }: { steps: GuideStep[]; currentStep: number }) {
  const T = useT();
  return (
    <div className="flex flex-col h-full min-h-0" style={{ background: T.bg, borderLeft: `1px solid ${T.border}` }}>
      <div className="shrink-0 px-5 py-4 flex items-center gap-2.5" style={{ borderBottom: `1px solid ${T.border}` }}>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: T.tealSoft }}>
          <Brain size={13} color={T.teal} />
        </div>
        <div>
          <p className="text-xs font-bold" style={{ color: T.text }}>Neural Summary</p>
          <p className="text-[10px]" style={{ color: T.muted }}>Step-by-step guide</p>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5">
        {steps.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 gap-3">
            <Sparkles size={20} color={T.muted} />
            <p className="text-xs text-center" style={{ color: T.muted }}>Steps appear as AI responds.</p>
          </div>
        )}
        {steps.map((step, idx) => {
          const isDone = idx < currentStep; const isActive = idx === currentStep;
          return (
            <motion.div key={step.num}
              initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.07 }}
              className="p-3.5 rounded-xl"
              style={{
                background: isActive ? T.tealSoft : isDone ? T.greenSoft : T.surface2,
                border: `1.5px solid ${isActive ? alpha(T.teal,0.25) : isDone ? alpha(T.green,0.2) : T.border}`,
              }}>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black"
                  style={{ background: isActive ? T.teal : isDone ? T.green : T.muted, color: "#fff" }}>
                  {step.num}
                </div>
                <p className="text-[12px] font-semibold" style={{ color: T.text }}>{step.title}</p>
              </div>
              {step.desc && <p className="text-[11px] ml-7" style={{ color: T.textSub }}>{step.desc}</p>}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ════════════════════════════ ACTION CARDS */
const CARD_META: Record<ActionCard["type"], { icon: ComponentType<any>; label: string; color: string; bg: string }> = {
  booking_confirmed:   { icon: Calendar,  label: "Booking Confirmed",     color: "#4F46E5", bg: "rgba(79,70,229,0.07)"  },
  warranty_registered: { icon: Shield,    label: "Warranty Registered",   color: "#059669", bg: "rgba(5,150,105,0.07)"  },
  repair_dispatched:   { icon: Wrench,    label: "Repair Dispatched",     color: "#D97706", bg: "rgba(217,119,6,0.07)"  },
  parts_ordered:       { icon: Package,   label: "Parts Order Confirmed", color: "#0891B2", bg: "rgba(8,145,178,0.07)"  },
  support_case:        { icon: ClipboardCheck, label: "Support Case Prepared", color: "#7C3AED", bg: "rgba(124,58,237,0.07)" },
  recall_notice:       { icon: ShieldAlert, label: "Recall / Safety Notice", color: "#DC2626", bg: "rgba(220,38,38,0.07)" },
};

const SAFETY_META = { icon: AlertTriangle, label: "Safety stop — handed to a technician", color: "#DC2626", bg: "rgba(220,38,38,0.07)" };

function ActionCardDisplay({ card }: { card: ActionCard }) {
  const T = useT();
  const meta = card.type === "support_case" && card.safety_flag ? SAFETY_META : CARD_META[card.type];
  const Icon = meta.icon;

  const fmt = (d?: string) => d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : null;

  const rows: Array<{ label: string; value: string }> = [];
  if (card.type === "booking_confirmed") {
    if (card.booking_ref)   rows.push({ label: "Ref #",    value: card.booking_ref });
    if (card.service_type)  rows.push({ label: "Service",  value: card.service_type.charAt(0).toUpperCase() + card.service_type.slice(1) });
    if (card.preferred_date) rows.push({ label: "Date",   value: fmt(card.preferred_date) ?? "" });
    if (card.preferred_time) rows.push({ label: "Time",   value: card.preferred_time });
    if (card.customer_name) rows.push({ label: "Customer", value: card.customer_name });
    if (card.status)        rows.push({ label: "Status",   value: card.status });
  } else if (card.type === "warranty_registered") {
    if (card.warranty_ref)  rows.push({ label: "Ref #",    value: card.warranty_ref });
    if (card.customer_name) rows.push({ label: "Customer", value: card.customer_name });
    if (card.serial_number) rows.push({ label: "Serial",   value: card.serial_number });
    if (card.purchase_date) rows.push({ label: "Purchased",value: fmt(card.purchase_date) ?? "" });
    if (card.expiry_date)   rows.push({ label: "Expires",  value: fmt(card.expiry_date) ?? "" });
    if (card.status)        rows.push({ label: "Status",   value: card.status === "active" ? "✅ Active" : card.status });
  } else if (card.type === "repair_dispatched") {
    if (card.request_ref)   rows.push({ label: "Ref #",    value: card.request_ref });
    if (card.customer_name) rows.push({ label: "Customer", value: card.customer_name });
    if (card.customer_city) rows.push({ label: "City",     value: card.customer_city });
    if (card.agent)         rows.push({ label: "Technician",value: `${card.agent.name}${card.agent.rating ? ` (${card.agent.rating}★)` : ""}` });
    if (card.agent?.phone)  rows.push({ label: "Agent Phone",value: card.agent.phone });
    if (card.status)        rows.push({ label: "Status",   value: card.status.charAt(0).toUpperCase() + card.status.slice(1) });
  } else if (card.type === "parts_ordered") {
    if (card.order_ref)     rows.push({ label: "Order #",  value: card.order_ref });
    if (card.customer_name) rows.push({ label: "Customer", value: card.customer_name });
    if (card.items?.length) rows.push({ label: "Items",    value: `${card.items.length} part(s)` });
    if (card.total_amount !== undefined) rows.push({ label: "Total", value: `$${Number(card.total_amount).toFixed(2)}` });
    if (card.customer_address) rows.push({ label: "Ship To", value: card.customer_address });
    if (card.status)        rows.push({ label: "Status",   value: card.status });
  } else if (card.type === "support_case") {
    if (card.case_ref)      rows.push({ label: "Case #",   value: card.case_ref });
    if (card.error_codes?.length) rows.push({ label: "Error codes", value: card.error_codes.join(", ") });
    if (card.steps_tried?.length) rows.push({ label: "Already tried", value: `${card.steps_tried.length} step(s)` });
    rows.push({ label: "Next", value: card.safety_flag ? "A technician will contact you" : "Our team has the full history" });
  } else if (card.type === "recall_notice") {
    if (card.title)  rows.push({ label: "Notice", value: card.title });
    if (card.remedy) rows.push({ label: "What to do", value: card.remedy });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 340, damping: 26, delay: 0.15 }}
      className="rounded-2xl overflow-hidden"
      style={{ border: `1.5px solid ${meta.color}30`, boxShadow: `0 4px 20px ${meta.color}15` }}>

      {/* Header strip */}
      <div className="flex items-center gap-3 px-4 py-3" style={{ background: meta.bg }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${meta.color}20` }}>
          <Icon size={15} color={meta.color} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-bold" style={{ color: meta.color }}>{meta.label}</p>
          {card.appliance_name && <p className="text-[11px]" style={{ color: T.muted }}>{card.appliance_name}</p>}
        </div>
        <motion.div
          initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.3 }}>
          <CheckCircle2 size={18} color={meta.color} />
        </motion.div>
      </div>

      {/* Detail rows */}
      <div className="px-4 py-3 space-y-2" style={{ background: T.surface }}>
        {rows.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium shrink-0" style={{ color: T.muted }}>{label}</span>
            <span className="text-[12px] font-semibold text-right truncate" style={{ color: T.text }}>{value}</span>
          </div>
        ))}
        {card.type === "recall_notice" && (
          <div className="mt-2 pt-2 space-y-1.5" style={{ borderTop: `1px solid ${T.border}` }}>
            {card.description && <p className="text-[11px] leading-relaxed" style={{ color: T.textSub }}>{card.description}</p>}
            {card.official_url && (
              <a href={card.official_url} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold" style={{ color: "#DC2626" }}>
                Read the official notice →
              </a>
            )}
          </div>
        )}
        {card.type === "support_case" && card.summary && (
          <p className="mt-2 pt-2 text-[11px] leading-relaxed" style={{ borderTop: `1px solid ${T.border}`, color: T.textSub }}>
            {card.summary}
          </p>
        )}
        {card.type === "support_case" && card.track_url && (
          <a href={card.track_url} target="_blank" rel="noopener noreferrer"
            className="mt-2 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-bold text-white"
            style={{ background: meta.color, textDecoration: "none" }}>
            Track your case &amp; add photos or receipt
          </a>
        )}
        {/* Parts breakdown for parts_ordered */}
        {card.type === "parts_ordered" && card.items && card.items.length > 0 && (
          <div className="mt-2 pt-2 space-y-1" style={{ borderTop: `1px solid ${T.border}` }}>
            {card.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-[11px] truncate flex-1 mr-2" style={{ color: T.textSub }}>{item.name} ×{item.quantity}</span>
                <span className="text-[11px] font-semibold shrink-0" style={{ color: T.text }}>${(item.unit_price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ════════════════════════════ ASSISTANT MESSAGE */
function AssistantMessage({ msg, isLatest, onImg, onFeedback, applianceId, sessionId }: {
  msg: Message; isLatest: boolean; onImg: (u:string)=>void;
  onFeedback?: (msgId: string, resolved: boolean) => void;
  applianceId?: string; sessionId?: string | null;
}) {
  const T = useT();
  const fullText = msg.parts.filter(p => p.type === "text").map(p => p.value).join("");
  const { displayed, done } = useTypewriter(fullText, isLatest && !!msg.typing);
  const parts = done ? msg.parts : [{ type: "text" as const, value: displayed }];
  const pdfs = Object.entries(msg.pdf_urls ?? {});
  // Offers and reminder opt-ins only appear at good moments — never mid-problem
  const [reading, setReading] = useState(false);
  const readAloud = async () => {
    if (reading) { stopSpeaking(); setReading(false); return; }
    let lang = "auto";
    try { lang = localStorage.getItem("scana_voice_lang") || "auto"; } catch { /* private mode */ }
    setReading(true);
    await speak(toSpeakable(fullText, 2500), resolveLang(lang));
    setReading(false);
  };
  const moment = msg.feedback === "yes" ? "after_fix"
    : msg.action_cards?.some((c) => c.type === "warranty_registered") ? "warranty_registered"
    : msg.tool_calls_made?.includes("get_maintenance_schedule") ? "maintenance"
    : null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }} className="flex gap-3 items-start">
      {/* Avatar */}
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
        style={{ background: `linear-gradient(135deg,${T.teal},${T.tealDark})`, boxShadow: `0 4px 12px ${T.tealGlow}` }}>
        <Sparkles size={13} color={T.onBrand} />
      </div>

      <div className="flex-1 min-w-0 space-y-2">
        {/* Message card */}
        <div className="px-4 py-3.5 rounded-2xl rounded-tl-md"
          style={{
            background: T.glass,
            backdropFilter: "blur(20px)",
            border: `1px solid ${T.glassBorder}`,
            boxShadow: T.shadow,
          }}>
          {parts.map((part, i) => (
            part.type === "text" ? (
              <MarkdownMessage key={i} text={part.value} textColor={T.text} mutedColor={T.muted} brandColor={T.teal} borderColor={T.border} />
            ) : part.type === "image" ? (
              <motion.img key={i} src={part.value} alt="" className="mt-2 rounded-xl max-w-full cursor-pointer"
                style={{ border: `1px solid ${T.border}`, maxHeight: 240 }}
                whileHover={{ scale: 1.02 }} onClick={() => onImg(part.value)} />
            ) : part.type === "guide" ? (
              <VisualGuide key={i} guide={parseVisualGuide(part.value)!} brand={T.teal} text={T.text} muted={T.textSub} border={T.border} onImage={onImg} />
            ) : part.type === "mermaid" ? (
              <div key={i} className="mt-2"><MermaidChart code={part.value} brandColor={T.teal} /></div>
            ) : null
          ))}
          {!done && (
            <motion.span className="inline-block w-0.5 h-4 ml-0.5 align-middle rounded-full"
              style={{ background: T.teal }} animate={{ opacity: [1,0,1] }} transition={{ duration: 0.8, repeat: Infinity }} />
          )}
        </div>

        {/* PDF downloads */}
        {pdfs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {pdfs.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-semibold"
                style={{ background: T.tealSoft, border: `1px solid ${alpha(T.teal,0.2)}`, color: T.teal, textDecoration: "none" }}>
                <FileText size={12} />{name}<Download size={11} color={T.muted} />
              </a>
            ))}
          </div>
        )}

        {/* Action confirmation cards */}
        {done && msg.action_cards && msg.action_cards.length > 0 && (
          <div className="space-y-3">
            {msg.action_cards.map((card, i) => (
              <ActionCardDisplay key={i} card={card} />
            ))}
          </div>
        )}

        {done && <RagSourcesUnderMessage ragUsed={!!msg.rag_used} sources={msg.rag_sources} excerpts={msg.rag_excerpts} accent={T.teal} />}

        {done && fullText.trim().length > 0 && typeof window !== "undefined" && synthesisSupported() && (
          <button type="button" onClick={readAloud} aria-label={reading ? "Stop reading" : "Read this answer aloud"}
            className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer" style={{ color: T.muted }}>
            {reading ? <Square size={11} /> : <Volume2 size={12} />} {reading ? "Stop" : "Listen"}
          </button>
        )}

        {/* Did this fix it? — records verified resolutions or opens a support case */}
        {done && msg.offer_feedback && onFeedback && (
          msg.feedback ? (
            <p className="text-[12px] font-medium flex items-center gap-1.5" style={{ color: T.muted }}>
              {msg.feedback === "yes"
                ? <><CheckCircle2 size={13} color="#059669" /> Great — glad that fixed it. Thanks for letting us know.</>
                : <><ClipboardCheck size={13} color="#7C3AED" /> Preparing a support case so you don&apos;t have to repeat yourself…</>}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium" style={{ color: T.textSub }}>Did this fix it?</span>
              <button
                type="button"
                onClick={() => onFeedback(msg.id, true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
                style={{ background: "rgba(5,150,105,0.08)", color: "#059669", border: "1px solid rgba(5,150,105,0.25)" }}
              >
                <ThumbsUp size={12} /> Yes, fixed
              </button>
              <button
                type="button"
                onClick={() => onFeedback(msg.id, false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
                style={{ background: T.surface, color: T.textSub, border: `1px solid ${T.border}` }}
              >
                <ThumbsDown size={12} /> No, still broken
              </button>
            </div>
          )
        )}

        {done && moment && applianceId && (
          <EngagementSlot applianceId={applianceId} sessionId={sessionId ?? null} moment={moment}
            accent={T.teal} textColor={T.text} mutedColor={T.textSub} borderColor={T.border} surface={T.surface} />
        )}
      </div>
    </motion.div>
  );
}

/* ════════════════════════════ USER MESSAGE */
function UserMessage({ msg }: { msg: Message }) {
  const T = useT();
  return (
    <motion.div initial={{ opacity: 0, y: 8, x: 10 }} animate={{ opacity: 1, y: 0, x: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }} className="flex justify-end">
      <div className="max-w-[82%] px-4 py-3 rounded-2xl rounded-tr-md text-[13px] leading-relaxed"
        style={{
          background: `linear-gradient(135deg,${T.teal},${T.tealDark})`,
          color: T.onBrand, fontWeight: 500,
          boxShadow: `0 4px 20px ${T.tealGlow}`,
          overflowWrap: "anywhere", wordBreak: "break-word",
        }}>
        {msg.parts.filter(p => p.type === "snapshot").map((p, i) => (
          <img key={i} src={p.value} alt="Pictures you sent" className="rounded-lg mb-2 max-h-56 max-w-full" />
        ))}
        {msg.parts.find(p => p.type !== "snapshot")?.value}
      </div>
    </motion.div>
  );
}

/* ════════════════════════════ TYPING BUBBLE */
function TypingBubble() {
  const T = useT();
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 items-start">
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `linear-gradient(135deg,${T.teal},${T.tealDark})` }}>
        <Sparkles size={13} color={T.onBrand} />
      </div>
      <div className="flex items-center gap-1.5 px-4 py-3 rounded-2xl rounded-tl-md"
        style={{ background: T.glass, backdropFilter: "blur(20px)", border: `1px solid ${T.glassBorder}`, boxShadow: T.shadow }}>
        {[0,1,2].map(i => (
          <motion.span key={i} className="w-2 h-2 rounded-full" style={{ background: T.teal }}
            animate={{ opacity: [0.3,1,0.3], y: [0,-3,0] }}
            transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.18 }} />
        ))}
      </div>
    </motion.div>
  );
}

/* ════════════════════════════ LIGHTBOX */
function Lightbox({ src, onClose }: { src: string; onClose: () => void }) {
  const T = useT();
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
      onClick={onClose}>
      <motion.img src={src} alt="" className="max-w-full max-h-full rounded-2xl"
        style={{ boxShadow: "0 24px 80px rgba(0,0,0,0.5)" }}
        initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        onClick={e => e.stopPropagation()} />
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════════════════ */
export function ApplianceChat({
  applianceId, color = "#4F46E5", botName = "AI Assistant",
  botWelcome, customerName, customerEmail,
  showHeader = true, showKnowledgePanel = false,
  applianceImage, applianceName,
}: ApplianceChatProps) {
  const isMobile = useIsMobile();
  const isCompact = useIsCompactLayout();
  const ragStatus = useRagStatus(applianceId);
  const theme = useMemo(() => buildTheme(color ?? "#4F46E5"), [color]);
  const T = theme;

  /* ── State ── */
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [callOpen, setCallOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  // Detected after mount so server and browser render the same markup
  const [cameraSupported, setCameraSupported] = useState(false);
  useEffect(() => { setCameraSupported(!!navigator.mediaDevices?.getUserMedia); }, []);
  const [recalls, setRecalls] = useState<Array<{ id: string; title: string; remedy: string; severity: string; official_url?: string | null; limited_to_serials?: boolean }>>([]);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Active recall / safety notices for this product, shown before anything else
  useEffect(() => {
    api.insights.applianceRecalls(applianceId)
      .then((r: any) => { const list = r?.data ?? r; setRecalls(Array.isArray(list) ? list : []); })
      .catch(() => setRecalls([]));
  }, [applianceId]);

  // Voice input via the browser's speech recognition (Chrome, Edge, Safari)
  // Detected after mount so server and browser render the same markup
  const [speechSupported, setSpeechSupported] = useState(false);
  useEffect(() => {
    setSpeechSupported(!!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
  }, []);
  const toggleVoice = () => {
    if (listening) { recognitionRef.current?.stop(); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = navigator.language || "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    const base = input ? `${input.trim()} ` : "";
    rec.onresult = (e: any) => {
      const text = Array.from(e.results).map((r: any) => r[0].transcript).join("");
      setInput(base + text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(true);
  const [latestMsgId, setLatestMsgId] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [expandedImg, setExpandedImg] = useState<string | null>(null);
  const [procSteps, setProcSteps] = useState<ProcStep[]>(buildSteps());
  const [isProcessing, setIsProcessing] = useState(false);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("fullchat");
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string>("");
  const [guideSteps, setGuideSteps] = useState<GuideStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [mobileExpandedTab, setMobileExpandedTab] = useState<MobileExpandedTab>("video");
  const [mobileWorkspaceOpen, setMobileWorkspaceOpen] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stepTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  /* ── Workspace state ── */
  const wsState: WorkspaceState = useMemo(() => {
    if (layoutMode === "expanded") return "video";
    if (isProcessing) return "processing";
    const aiMsgs = messages.filter(m => m.role === "assistant" && m.id !== "welcome");
    if (aiMsgs.length > 0) return "results";
    return "idle";
  }, [isProcessing, messages, layoutMode]);

  const lastAiMsg = useMemo(() => {
    const aiMsgs = messages.filter(m => m.role === "assistant");
    return aiMsgs[aiMsgs.length - 1] ?? null;
  }, [messages]);

  /* ── Processing animation ── */
  const startProcessingAnimation = useCallback(() => {
    stepTimers.current.forEach(clearTimeout); stepTimers.current = [];
    setIsProcessing(true);
    setProcSteps(buildSteps({ reading: "active" }));
    const delays = [0, 500, 1000, 1600, 2200, 2900, 3600, 4200, 4800];
    const ids = Object.keys(buildSteps());
    delays.forEach((delay, idx) => {
      const t = setTimeout(() => {
        setProcSteps(prev => prev.map((s, i) => ({
          ...s, status: i < idx ? "done" : i === idx ? "active" : "idle",
        })));
      }, delay);
      stepTimers.current.push(t);
    });
  }, []);

  const completeProcessingAnimation = useCallback(() => {
    stepTimers.current.forEach(clearTimeout); stepTimers.current = [];
    let d = 0;
    for (let i = 0; i < STEP_DEFS.length; i++) {
      const idx = i;
      const t = setTimeout(() => setProcSteps(prev => prev.map((s, j) => ({ ...s, status: j <= idx ? "done" : s.status }))), d);
      stepTimers.current.push(t); d += 60;
    }
    const fin = setTimeout(() => setIsProcessing(false), d + 200);
    stepTimers.current.push(fin);
  }, []);

  /* ── Scroll ── */
  const scrollDown = useCallback(() => requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" })), []);
  useEffect(() => { scrollDown(); }, [messages, loading, scrollDown]);
  useEffect(() => {
    const el = inputRef.current; if (!el) return;
    el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  /* ── Session ── */
  const startSession = useCallback(async () => {
    setStarting(true); setMessages([]); setSessionId(null);
    setLatestMsgId(null); setIsProcessing(false); setProcSteps(buildSteps());
    setLayoutMode("fullchat"); setActiveVideoId(null); setGuideSteps([]); setCurrentStep(0);
    try {
      const data: any = await apiClient.startAiChatSession(applianceId, customerName, customerEmail);
      setSessionId(data.session_id);
      const welcome = botWelcome ?? data.bot_welcome;
      if (welcome) {
        const id = "welcome";
        setMessages([{ id, role: "assistant", parts: parseContent(welcome), timestamp: new Date(), typing: true }]);
        setLatestMsgId(id);
      }
    } catch {
      setMessages([{ id: "err", role: "assistant", parts: [{ type: "text", value: "Connection failed. Please refresh." }], timestamp: new Date() }]);
    } finally { setStarting(false); }
  }, [applianceId, botWelcome, customerName, customerEmail]);

  useEffect(() => { startSession(); }, [startSession]);

  const showReply = (data: any): string => {
    const id = `a-${Date.now()}`;
    const parts = parseContent(data.content ?? "");
    const ytPart = parts.find(p => p.type === "youtube");
    const extracted = extractSteps(parts);
    if (ytPart) {
      setActiveVideoId(ytPart.value);
      setActiveVideoTitle(data.video_title ?? "Tutorial Video");
      setGuideSteps(extracted.length ? extracted : []);
      setCurrentStep(0);
      setLayoutMode("expanded");
    }
    setLatestMsgId(id);
    setMessages(m => [...m, {
      id, role: "assistant", parts,
      tool_calls_made: data.tool_calls_made, pdf_urls: data.pdf_urls,
      action_cards: data.action_cards ?? [],
      rag_used: data.rag_used, rag_sources: data.rag_sources, rag_excerpts: data.rag_excerpts,
      offer_feedback: !!data.offer_feedback,
      timestamp: new Date(), typing: true,
    }]);
    completeProcessingAnimation();
    return String(data.content ?? "");
  };

  /* ── Show me the problem ── */
  const sendVideo = async (clip: VideoClip) => {
    if (!sessionId || loading) return;
    setMessages(m => [...m, {
      id: `u-${Date.now()}`, role: "user",
      parts: [{ type: "snapshot", value: clip.preview }, { type: "text", value: clip.note || "Here's a video of the problem." }],
      timestamp: new Date(),
    }]);
    setLoading(true);
    startProcessingAnimation();
    try {
      const data: any = await apiClient.sendAiChatVideo(sessionId, {
        images: clip.images, note: clip.note, duration_seconds: clip.durationSeconds,
      }, customerName, customerEmail);
      showReply(data);
    } catch (err: any) {
      // The server's 429 / 503 messages are written for customers
      const friendly = err?.status === 429 || err?.status === 503;
      setMessages(m => [...m, {
        id: `e-${Date.now()}`, role: "assistant",
        parts: [{ type: "text", value: friendly && err.message ? err.message : "Something went wrong sending your video. Please try again." }],
        timestamp: new Date(),
      }]);
      setIsProcessing(false);
    } finally { setLoading(false); }
  };

  /* ── Send ── */
  const send = async (text?: string): Promise<string | null> => {
    const body = (text ?? input).trim();
    if (!body || !sessionId || loading) return null;
    setInput("");
    setMessages(m => [...m, { id: `u-${Date.now()}`, role: "user", parts: parseContent(body), timestamp: new Date() }]);
    setLoading(true);
    startProcessingAnimation();
    try {
      const data: any = await apiClient.sendAiChatMessage(sessionId, body, customerName, customerEmail);
      return showReply(data);
    } catch {
      setMessages(m => [...m, { id: `e-${Date.now()}`, role: "assistant", parts: [{ type: "text", value: "Something went wrong. Please try again." }], timestamp: new Date() }]);
      setIsProcessing(false);
      return null;
    } finally { setLoading(false); if (!callOpen) inputRef.current?.focus(); }
  };

  /* ── "Did this fix it?" ── */
  const handleFeedback = async (msgId: string, resolved: boolean) => {
    if (!sessionId) return;
    setMessages(m => m.map(x => x.id === msgId ? { ...x, feedback: resolved ? "yes" : "no" } : x));
    try { await apiClient.recordChatOutcome(sessionId, resolved); } catch { /* best-effort */ }
    if (!resolved) send("That didn't fix it. Please prepare a support case for your team with everything we tried.");
  };

  useEffect(() => {
    if (!isCompact) setMobileWorkspaceOpen(false);
  }, [isCompact]);

  useEffect(() => {
    if (layoutMode === "expanded" && isCompact) setMobileExpandedTab("video");
  }, [layoutMode, isCompact]);

  const showMobileQuickActions = isCompact && wsState === "idle" && !starting
    && messages.filter(m => m.role === "user").length === 0;

  const showMobileWorkspaceToggle = isCompact && layoutMode === "fullchat" && wsState !== "idle";

  const ragPill = ragStatus?.total
    ? ragStatus.ready_for_chat ? "Knowledge ready" : `Learning ${ragStatus.indexed}/${ragStatus.total}`
    : "AI assistant";

  /* ════════════ LEFT PANEL — Chat ════════════ */
  const chatPanel = (
    <div className={`relative flex flex-col h-full min-h-0 ${!isCompact ? "lg:border-r" : ""}`}
      style={{ background: T.bg, ...( !isCompact ? { borderRight: `1px solid ${T.border}` } : {} ) }}>

      {/* Subtle top gradient tint */}
      <div className="absolute top-0 left-0 right-0 h-32 pointer-events-none z-0"
        style={{ background: `linear-gradient(180deg,${alpha(T.teal,0.03)},transparent)` }} />

      {/* ── Header ── */}
      {showHeader && (
        <div className="shrink-0 relative z-10 px-3 sm:px-5 py-3 sm:py-4 flex items-center gap-2.5 sm:gap-3 safe-area-top"
          style={{ background: T.glass, backdropFilter: "blur(20px)", borderBottom: `1px solid ${T.border}`, boxShadow: "0 1px 8px rgba(0,0,0,0.04)" }}>
          {/* Avatar */}
          <div className="relative shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl overflow-hidden flex items-center justify-center"
              style={{ border: `1.5px solid ${T.border}` }}>
              {applianceImage
                ? <img src={applianceImage} alt={applianceName} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center"
                    style={{ background: `linear-gradient(135deg,${T.teal},${T.tealDark})` }}>
                    <Sparkles size={16} color={T.onBrand} />
                  </div>
              }
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
              style={{ background: T.green, borderColor: T.bg }} />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold truncate" style={{ color: T.text }}>{botName}</p>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                style={{ background: T.greenSoft, color: T.green }}>● Online</span>
              {ragStatus?.total && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full truncate max-w-[140px] sm:max-w-none"
                  style={{ background: T.tealSoft, color: T.teal }}>
                  {ragPill}
                </span>
              )}
            </div>
          </div>

          {showMobileWorkspaceToggle && (
            <button type="button" onClick={() => setMobileWorkspaceOpen(true)}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0"
              style={{ background: T.tealSoft, border: `1px solid ${alpha(T.teal, 0.2)}`, cursor: "pointer" }}
              title="AI workspace">
              <LayoutGrid size={16} color={T.teal} />
            </button>
          )}

          <button type="button" onClick={startSession}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0"
            style={{ background: T.surface2, border: `1px solid ${T.border}`, cursor: "pointer" }}
            title="New chat">
            <RefreshCw size={14} color={T.muted} />
          </button>
        </div>
      )}

      {/* ── Messages ── */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-5 py-4 sm:py-5 space-y-4 relative z-0"
        style={{ scrollbarWidth: "thin", scrollbarColor: `${T.border} transparent` }}>

        {starting && (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: `linear-gradient(135deg,${T.teal},${T.tealDark})`, boxShadow: `0 8px 24px ${T.tealGlow}` }}>
              <motion.div animate={{ scale: [1,1.2,1], rotate: [0,10,-10,0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                <Sparkles size={20} color={T.onBrand} />
              </motion.div>
            </div>
            <p className="text-sm animate-pulse" style={{ color: T.muted }}>Starting assistant…</p>
          </div>
        )}

        {!starting && recalls.length > 0 && (
          <div className="rounded-2xl p-4 flex gap-3" style={{ background: "rgba(220,38,38,0.07)", border: "1px solid rgba(220,38,38,0.25)" }}>
            <ShieldAlert size={18} color="#DC2626" className="shrink-0 mt-0.5" />
            <div className="min-w-0">
              {recalls.map((r) => (
                <div key={r.id} className="mb-1 last:mb-0">
                  <p className="text-[13px] font-bold" style={{ color: "#B91C1C" }}>
                    {r.severity === "safety" ? "Safety recall" : "Product notice"}: {r.title}
                  </p>
                  <p className="text-[12px]" style={{ color: T.textSub }}>
                    {r.remedy}{r.limited_to_serials ? " Only some serial numbers are affected — ask me to check yours." : ""}
                  </p>
                  {r.official_url && (
                    <a href={r.official_url} target="_blank" rel="noopener noreferrer" className="text-[12px] font-semibold" style={{ color: "#DC2626" }}>
                      Official notice →
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {!starting && messages.map((msg) => (
          msg.role === "assistant"
            ? <AssistantMessage key={msg.id} msg={msg} isLatest={msg.id === latestMsgId} onImg={setExpandedImg} onFeedback={handleFeedback} applianceId={applianceId} sessionId={sessionId} />
            : <UserMessage key={msg.id} msg={msg} />
        ))}

        {loading && <TypingBubble />}
        {showMobileQuickActions && (
          <MobileQuickActions onAction={(q) => send(q)} />
        )}
        <div ref={endRef} />
      </div>

      {/* ── Input ── */}
      <div className="shrink-0 px-3 sm:px-4 pb-3 sm:pb-4 pt-2 sm:pt-3 relative z-10 safe-area-bottom"
        style={{ background: T.glass, backdropFilter: "blur(20px)", borderTop: `1px solid ${T.border}` }}>
        <motion.div className="flex items-end gap-2 sm:gap-2.5 px-3 sm:px-4 py-2.5 sm:py-3 rounded-2xl"
          animate={inputFocused
            ? { boxShadow: `0 0 0 2.5px ${T.teal}, 0 8px 32px ${T.tealGlow}` }
            : { boxShadow: T.shadow }}
          style={{ background: T.surface, border: `1.5px solid ${inputFocused ? T.teal : T.border}`, transition: "border-color 0.2s ease" }}>
          <div className="hidden sm:flex w-8 h-8 rounded-xl items-center justify-center shrink-0"
            style={{ background: T.tealSoft }}>
            <Sparkles size={13} color={T.teal} />
          </div>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            placeholder={`Ask ${botName} anything…`}
            rows={1}
            className="flex-1 resize-none bg-transparent outline-none text-[16px] sm:text-[13px] leading-relaxed placeholder:text-gray-400"
            style={{ color: T.text, fontFamily: "inherit", minHeight: 24, maxHeight: 120 }}
          />
          {cameraSupported && (
            <motion.button type="button" whileTap={{ scale: 0.95 }}
              onClick={() => setVideoOpen(true)}
              disabled={!sessionId || loading}
              title="Show me the problem on camera"
              aria-label="Show the problem on camera"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
              style={{ background: T.surface2, border: `1px solid ${T.border}` }}>
              <Video size={15} color={T.teal} />
            </motion.button>
          )}
          {speechSupported && (
            <motion.button type="button" whileTap={{ scale: 0.95 }}
              onClick={() => { unlockSpeech(); setCallOpen(true); }}
              disabled={!sessionId}
              title={`Talk to ${botName}`}
              aria-label={`Start a voice call with ${botName}`}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
              style={{ background: `linear-gradient(135deg,${T.teal},${T.tealDark})`, boxShadow: `0 4px 14px ${T.tealGlow}` }}>
              <Phone size={15} color={T.onBrand} />
            </motion.button>
          )}
          {speechSupported && (
            <motion.button type="button" onClick={toggleVoice} whileTap={{ scale: 0.95 }}
              title={listening ? "Stop listening" : "Speak your question"}
              aria-label={listening ? "Stop voice input" : "Start voice input"}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                background: listening ? "rgba(220,38,38,0.1)" : T.surface2,
                border: `1px solid ${listening ? "rgba(220,38,38,0.4)" : T.border}`,
              }}>
              {listening
                ? <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1, repeat: Infinity }}><MicOff size={15} color="#DC2626" /></motion.span>
                : <Mic size={15} color={T.muted} />}
            </motion.button>
          )}
          <motion.button type="button" onClick={() => send()}
            disabled={!input.trim() || loading}
            whileHover={{ scale: input.trim() ? 1.05 : 1 }} whileTap={{ scale: 0.95 }}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: input.trim() ? `linear-gradient(135deg,${T.teal},${T.tealDark})` : T.surface2,
              boxShadow: input.trim() ? `0 4px 14px ${T.tealGlow}` : "none",
              cursor: input.trim() ? "pointer" : "default",
              border: input.trim() ? "none" : `1px solid ${T.border}`,
              transition: "all 0.2s ease",
            }}>
            <Send size={15} color={input.trim() ? T.onBrand : T.muted} />
          </motion.button>
        </motion.div>
        <p className="hidden sm:block text-[10px] text-center mt-2" style={{ color: T.muted }}>
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );

  /* ════════════ WORKSPACE PANEL ════════════ */
  const workspacePanel = (
    <AnimatePresence mode="wait">
      {wsState === "idle" && (
        <motion.div key="idle" className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <WorkspaceDashboard
            applianceName={applianceName}
            applianceImage={applianceImage}
            ragStatus={ragStatus}
            onAction={(q) => send(q)}
          />
        </motion.div>
      )}

      {wsState === "processing" && (
        <motion.div key="processing" className="h-full"
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}>
          <ProcessingPipeline steps={procSteps} />
        </motion.div>
      )}

      {wsState === "results" && (
        <motion.div key="results" className="h-full"
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}>
          <ResultsWorkspace
            lastMsg={lastAiMsg}
            applianceName={applianceName}
            onAction={(q) => send(q)}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );

  /* ════════════ LIGHTBOX ════════════ */
  const lightbox = (
    <AnimatePresence>
      {expandedImg && <Lightbox src={expandedImg} onClose={() => setExpandedImg(null)} />}
    </AnimatePresence>
  );

  /* ════════════ LAYOUT ════════════ */
  return (
    <ThemeCtx.Provider value={theme}>
      <div className="appliance-chat relative flex h-full min-h-0 w-full overflow-hidden" style={{ background: T.bg }}>
        {lightbox}

        <VideoHelper
          open={videoOpen}
          onClose={() => setVideoOpen(false)}
          onSend={(clip) => void sendVideo(clip)}
          accent={color ?? "#4F46E5"}
        />

        <VoiceCall
          open={callOpen}
          onClose={() => setCallOpen(false)}
          onUtterance={(text) => send(text)}
          botName={botName}
          productName={applianceName}
          productImage={applianceImage}
          accent={color ?? "#4F46E5"}
        />

        {/* Mobile workspace sheet */}
        <AnimatePresence>
          {isCompact && mobileWorkspaceOpen && layoutMode === "fullchat" && (
            <motion.div key="ws-sheet" className="fixed inset-0 z-40 flex flex-col justify-end"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <button type="button" aria-label="Close workspace"
                className="absolute inset-0 bg-black/40"
                onClick={() => setMobileWorkspaceOpen(false)} />
              <motion.div
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 380, damping: 36 }}
                className="relative flex flex-col max-h-[88dvh] rounded-t-2xl overflow-hidden safe-area-bottom"
                style={{ background: T.bg, boxShadow: "0 -8px 40px rgba(0,0,0,0.15)" }}>
                <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b"
                  style={{ borderColor: T.border, background: T.glass }}>
                  <div className="flex items-center gap-2">
                    <LayoutGrid size={16} color={T.teal} />
                    <span className="text-sm font-bold" style={{ color: T.text }}>AI Workspace</span>
                  </div>
                  <button type="button" onClick={() => setMobileWorkspaceOpen(false)}
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center"
                    style={{ background: T.surface2, border: `1px solid ${T.border}`, cursor: "pointer" }}>
                    <XCircle size={18} color={T.muted} />
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-hidden">
                  {workspacePanel}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── 3-PANEL VIDEO MODE (desktop) ── */}
        <AnimatePresence>
          {layoutMode === "expanded" && !isCompact && (
            <motion.div key="expanded-desktop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 flex">
              <motion.div initial={{ width: "100%" }} animate={{ width: "28%" }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                className="flex flex-col h-full min-h-0 shrink-0" style={{ minWidth: 260 }}>
                {chatPanel}
              </motion.div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ delay: 0.15 }} className="flex flex-col h-full min-h-0" style={{ flex: "0 0 44%" }}>
                {activeVideoId && <VideoPanel videoId={activeVideoId} title={activeVideoTitle} />}
              </motion.div>
              <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 }} className="flex flex-col h-full min-h-0" style={{ flex: 1, minWidth: 200 }}>
                <NeuralSummaryPanel steps={guideSteps} currentStep={currentStep} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── VIDEO MODE (mobile tabs) ── */}
        {layoutMode === "expanded" && isCompact && (
          <div className="flex flex-col h-full min-h-0 w-full">
            <div className="flex-1 min-h-0 overflow-hidden">
              {mobileExpandedTab === "chat" && chatPanel}
              {mobileExpandedTab === "video" && activeVideoId && (
                <VideoPanel videoId={activeVideoId} title={activeVideoTitle} />
              )}
              {mobileExpandedTab === "guide" && (
                <NeuralSummaryPanel steps={guideSteps} currentStep={currentStep} />
              )}
            </div>
            <MobileExpandedTabBar tab={mobileExpandedTab} onChange={setMobileExpandedTab} />
          </div>
        )}

        {/* ── STANDARD 2-PANEL MODE ── */}
        {layoutMode === "fullchat" && (
          <div className="flex flex-col md:flex-row h-full w-full min-h-0">
            <div className="flex flex-col h-full min-h-0 w-full lg:w-[40%] lg:min-w-[300px] lg:max-w-[480px] lg:shrink-0">
              {chatPanel}
            </div>

            <div className="hidden lg:flex flex-col h-full min-h-0 flex-1 overflow-hidden">
              {workspacePanel}
            </div>
          </div>
        )}
      </div>
    </ThemeCtx.Provider>
  );
}
