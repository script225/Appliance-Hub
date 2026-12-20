"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Download, Upload, Trash2, FileText,
  MessageSquare, BarChart3, CheckCircle2, Clock, AlertCircle,
  Palette, Save, Copy, Check, ExternalLink, Bot, Sparkles, QrCode, CalendarClock, Rocket, EyeOff,
} from "lucide-react";
import { api } from "@/lib/api-client";
import { KnowledgePanel } from "@/components/dashboard/knowledge-panel";
import { MaintenancePanel, ApplianceGaps } from "@/components/dashboard/maintenance-panel";
import { DocTestPanel } from "@/components/dashboard/insight-panels";
import { ApplianceImage } from "@/components/dashboard/appliance-image";
import { TabBar, StatTile, FilterChips, StatusPill, Avatar, EmptyState, cardStyle } from "@/components/dashboard/ui";
import { applianceChatUrl, qrImageUrl as buildQrImageUrl, isLocalOnlyUrl } from "@/lib/qr";

// ── Doc type badge ────────────────────────────────────────────────────
const docTypeColor: Record<string, { bg: string; color: string }> = {
  Manual:        { bg: "#EEF2FF", color: "#4F46E5" },
  Warranty:      { bg: "#ECFDF5", color: "#059669" },
  "Parts Catalog": { bg: "#FFF7ED", color: "#C2410C" },
  "Error Codes": { bg: "#FEF2F2", color: "#DC2626" },
  "Service Guide": { bg: "#F0FDF4", color: "#16A34A" },
};

// ── Claim status config ───────────────────────────────────────────────
const claimStatusCfg = {
  open:     { icon: AlertCircle,  bg: "#FEF2F2", color: "#DC2626", label: "Open"     },
  pending:  { icon: Clock,        bg: "#FFFBEB", color: "#D97706", label: "Pending"  },
  resolved: { icon: CheckCircle2, bg: "#ECFDF5", color: "#059669", label: "Resolved" },
};

// Dedupe in-flight fetches (React Strict Mode remounts useEffect before the first completes)
const applianceRequests = new Map<string, Promise<unknown>>();
const claimsRequests = new Map<string, Promise<unknown>>();
const documentsRequests = new Map<string, Promise<unknown>>();

function dedupeRequest<T>(
  cache: Map<string, Promise<unknown>>,
  key: string,
  request: () => Promise<T>
): Promise<T> {
  const existing = cache.get(key);
  if (existing) return existing as Promise<T>;
  const promise = request().finally(() => cache.delete(key));
  cache.set(key, promise);
  return promise;
}

function parseDocumentsResponse(response: { data?: unknown } | unknown): any[] {
  const root = response as { data?: unknown; documents?: unknown };
  const payload = root.data ?? response;

  let list: unknown[] = [];
  if (Array.isArray(payload)) {
    list = payload;
  } else if (payload && typeof payload === 'object') {
    const obj = payload as { data?: unknown; documents?: unknown; items?: unknown };
    if (Array.isArray(obj.documents)) list = obj.documents;
    else if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.data)) list = obj.data;
  } else if (Array.isArray(root.documents)) {
    list = root.documents;
  }

  return list.map(normalizeDocument);
}

function normalizeDocument(doc: any) {
  const sizeBytes = doc.size_bytes ?? doc.file_size_bytes ?? doc.bytes;
  const sizeRaw = doc.size ?? doc.file_size;
  let size = '—';
  if (typeof sizeRaw === 'string') size = sizeRaw;
  else if (typeof sizeRaw === 'number') size = `${(sizeRaw / 1024 / 1024).toFixed(1)} MB`;
  else if (typeof sizeBytes === 'number') size = `${(sizeBytes / 1024 / 1024).toFixed(1)} MB`;

  const uploadedAt =
    doc.uploadedAt ??
    doc.uploaded_at ??
    doc.created_at ??
    doc.createdAt ??
    '—';

  return {
    id: doc.id ?? doc.file_id ?? doc.document_id ?? doc._id,
    name: doc.name ?? doc.filename ?? doc.file_name ?? doc.original_name ?? doc.title ?? 'Document',
    size,
    type: doc.type ?? doc.doc_type ?? doc.category ?? doc.document_type ?? 'Manual',
    uploadedAt: typeof uploadedAt === 'string'
      ? uploadedAt.slice(0, 10)
      : '—',
  };
}

// ── Page ─────────────────────────────────────────────────────────────
export default function ApplianceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  // All hooks must be defined before any conditional returns
  const [appliance, setAppliance] = useState<any>(null);
  const [claimFilter, setClaimFilter] = useState<"all" | "open" | "pending" | "resolved">("all");
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingBot, setSavingBot] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [tab, setTab] = useState<"overview" | "documents" | "knowledge" | "maintenance" | "bot" | "claims">("overview");
  const [knowledgeRefresh, setKnowledgeRefresh] = useState(0);
  const [docs, setDocs] = useState<any[]>([]);
  const [dragging, setDragging] = useState(false);
  const [botName, setBotName] = useState("");
  const [botWelcome, setBotWelcome] = useState("");
  const [botColor, setBotColor] = useState("#4F46E5");
  const [category, setCategory] = useState("");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [qrScanUrl, setQrScanUrl] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  // ── localStorage mock helpers ─────────────────────────────────────
  const MOCK_KEY = "scana_mock_appliances";
  const getMockAppliance = (applianceId: string) => {
    try {
      const list = JSON.parse(localStorage.getItem(MOCK_KEY) || "[]");
      return list.find((a: any) => a.id === applianceId) || null;
    } catch { return null; }
  };

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      // ── If this is a mock appliance (created while backend was offline),
      //    load it straight from localStorage — no API call needed.
      if (id.startsWith("mock-")) {
        const mock = getMockAppliance(id);
        if (cancelled) return;
        if (mock) {
          setAppliance(mock);
          setClaims([]);
          setDocs(Array.isArray(mock.documents) ? mock.documents : []);
        } else {
          setError("Appliance not found in local storage. It may have been removed.");
        }
        setLoading(false);
        return;
      }

      try {
        const applianceResponse = await dedupeRequest(
          applianceRequests,
          id,
          () => api.appliances.getById(id)
        );
        if (cancelled) return;

        const applianceData = (applianceResponse.data || applianceResponse) as any;
        if (applianceData && applianceData.id) {
          setAppliance(applianceData);
        } else {
          setError("Appliance data not found in response");
        }

        // Fetch claims — don't let this failure block the whole page
        try {
          const claimsResponse = await dedupeRequest(
            claimsRequests,
            id,
            () => api.appliances.getClaims(id)
          );
          if (cancelled) return;

          const claimsData = claimsResponse.data || claimsResponse;
          if (Array.isArray(claimsData)) {
            setClaims(claimsData);
          } else if (claimsResponse.data && Array.isArray(claimsResponse.data)) {
            setClaims(claimsResponse.data);
          }
        } catch (claimsErr) {
          console.warn("Could not load claims (non-fatal):", claimsErr);
          if (!cancelled) setClaims([]);
        }

        // Fetch documents from dedicated endpoint
        try {
          const documentsResponse = await dedupeRequest(
            documentsRequests,
            id,
            () => api.appliances.getDocuments(id)
          );
          if (cancelled) return;
          setDocs(parseDocumentsResponse(documentsResponse));
        } catch (docsErr) {
          console.warn("Could not load documents (non-fatal):", docsErr);
          if (!cancelled) setDocs([]);
        }
      } catch (err) {
        if (cancelled) return;

        const errMsg = err instanceof Error ? err.message : "Failed to fetch appliance details";
        console.error("Error fetching appliance from API:", err);

        const mock = getMockAppliance(id);
        if (mock) {
          setAppliance(mock);
          setClaims([]);
          setDocs(Array.isArray(mock.documents) ? mock.documents : []);
        } else {
          setError(errMsg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Initialize bot config from appliance data once it loads
  useEffect(() => {
    if (appliance) {
      if (appliance.bot_name && !botName) {
        setBotName(appliance.bot_name);
      }
      if (appliance.bot_welcome && !botWelcome) {
        setBotWelcome(appliance.bot_welcome);
      }
      if (appliance.color && botColor === "#4F46E5") {
        setBotColor(appliance.color);
      }
      if (appliance.category && !category) {
        setCategory(appliance.category);
      }
    }
  }, [appliance, docs.length, botName, botWelcome, botColor, category]);

  // Build the QR locally so it encodes this site's public address (the backend's
  // APP_BASE_URL defaults to localhost, which phones can't open).
  useEffect(() => {
    if (id.startsWith("mock-")) {
      setQrImageUrl(null);
      setQrScanUrl(null);
      return;
    }

    const scanUrl = applianceChatUrl(id);
    setQrScanUrl(scanUrl);
    setQrImageUrl(buildQrImageUrl(scanUrl));

    // Still ask the API so a QR record exists for scan tracking (best-effort).
    api.appliances.getQrCodes(id).catch((err) => console.warn("Could not register QR with API:", err));
  }, [id]);

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ color: "var(--color-muted)" }}>
        Loading appliance details...
      </div>
    );
  }

  if (error || !appliance) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div style={{ color: "#EF4444", marginBottom: "1rem" }}>
          <p className="font-semibold">Error Loading Appliance</p>
          <p className="text-sm mt-1">{error || "Appliance not found"}</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg text-sm font-semibold text-white"
          style={{ backgroundColor: "#4F46E5" }}
        >
          Retry
        </button>
        <button
          onClick={() => router.push("/dashboard/appliances")}
          className="px-4 py-2 rounded-lg text-sm font-semibold ml-2"
          style={{ backgroundColor: "#E2E8F0", color: "#64748B" }}
        >
          Back to Appliances
        </button>
      </div>
    );
  }

  if (!appliance) {
    return (
      <div className="p-8 text-center" style={{ fontFamily: "var(--font-sans)", color: "var(--color-sub)" }}>
        Appliance not found.{" "}
        <button onClick={() => router.push("/dashboard")} style={{ color: "var(--color-primary)" }}>
          Back to dashboard
        </button>
      </div>
    );
  }

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type === "application/pdf");
    addFiles(files);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(Array.from(e.target.files));
  };

  const addFiles = async (files: File[]) => {
    for (const file of files) {
      try {
        setUploadingDoc(true);
        await api.appliances.uploadDocument(id, file);
        setKnowledgeRefresh((n) => n + 1);

        const documentsResponse = await api.appliances.getDocuments(id);
        setDocs(parseDocumentsResponse(documentsResponse));
      } catch (err) {
        console.error("Error uploading document:", err);
        alert("Failed to upload " + file.name + ": " + (err instanceof Error ? err.message : "Unknown error"));
      } finally {
        setUploadingDoc(false);
      }
    }
  };

  const removeDoc = async (fileId: string) => {
    try {
      await api.appliances.deleteDocument(id, fileId);
      const documentsResponse = await api.appliances.getDocuments(id);
      setDocs(parseDocumentsResponse(documentsResponse));
    } catch (err) {
      console.error("Error deleting document:", err);
      alert("Failed to delete document: " + (err instanceof Error ? err.message : "Unknown error"));
    }
  };

  const handleSaveBot = async () => {
    try {
      setSavingBot(true);
      const result = await api.appliances.update(id, {
        bot_name: botName,
        bot_welcome: botWelcome,
        color: botColor,
        category: category,
      });

      if (result.data) {
        setAppliance(result.data);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } catch (err) {
      console.error("Error saving bot config:", err);
      alert("Failed to save bot configuration: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setSavingBot(false);
    }
  };

  const handleTogglePublish = async () => {
    const next = appliance.status === "active" ? "draft" : "active";
    if (next === "draft" && !confirm("Unpublish this product? It goes back to draft.")) return;
    try {
      setPublishing(true);
      const result = await api.appliances.update(id, { business_id: appliance.business_id, status: next });
      setAppliance(result.data ?? { ...appliance, status: next });
    } catch (err) {
      alert(`Could not ${next === "active" ? "publish" : "unpublish"}: ${err instanceof Error ? err.message : "unknown error"}`);
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteAppliance = async () => {
    if (!confirm("Are you sure you want to delete this appliance? This action cannot be undone.")) {
      return;
    }

    try {
      setDeleting(true);
      await api.appliances.delete(id);

      // Wait a moment for backend to process
      await new Promise(resolve => setTimeout(resolve, 500));

      alert("Appliance deleted successfully");
      router.push("/dashboard/appliances");
    } catch (err) {
      console.error("❌ Error deleting appliance:", err);
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      alert("Failed to delete appliance: " + errorMsg);
      setDeleting(false);
    }
  };

  const handleCopyQR = () => {
    if (!qrScanUrl) return;
    navigator.clipboard.writeText(qrScanUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = async () => {
    if (!qrImageUrl) return;
    const fileBase = (appliance?.model || appliance?.sku || appliance?.name || "appliance")
      .toString().trim().replace(/[^\w.-]+/g, "-");
    try {
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const ext = blob.type.includes("svg") ? "svg" : "png";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${fileBase}-qr.${ext}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      const link = document.createElement("a");
      link.href = qrImageUrl;
      link.download = `${fileBase}-qr.png`;
      link.target = "_blank";
      link.click();
    }
  };

  const visibleClaims = claimFilter === "all" ? claims : claims.filter((c) => c.status === claimFilter);

  const tabs = [
    { key: "overview",  label: "Overview",       icon: BarChart3      },
    { key: "documents", label: "Documents",       icon: FileText       },
    { key: "knowledge", label: "AI Knowledge",    icon: Sparkles       },
    { key: "bot",       label: "Configure Bot",   icon: MessageSquare  },
    { key: "maintenance", label: "Maintenance",   icon: CalendarClock  },
    { key: "claims",    label: "Claim History",   icon: CheckCircle2   },
  ] as const;

  return (
    <div className="min-h-screen" style={{ fontFamily: "var(--font-sans)" }}>

      {/* ── Header ── */}
      <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6">
        <button
          onClick={() => router.push("/dashboard/appliances")}
          className="flex items-center gap-1.5 text-xs font-medium mb-3 transition-opacity hover:opacity-70"
          style={{ color: "var(--color-muted)" }}
        >
          <ArrowLeft size={14} />
          All appliances
        </button>

        <div
          className="rounded-3xl overflow-hidden flex flex-col sm:flex-row"
          style={{
            backgroundColor: "var(--color-card)",
            border: "1px solid var(--color-border)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div className="relative sm:w-56 md:w-64 aspect-[16/9] sm:aspect-auto shrink-0">
            <ApplianceImage appliance={appliance} className="absolute inset-0 w-full h-full" iconSize={48} />
            <span className="absolute bottom-0 left-0 right-0 h-1 sm:hidden" style={{ backgroundColor: appliance.color }} />
          </div>
          <span className="hidden sm:block w-1 shrink-0" style={{ backgroundColor: appliance.color }} />

          <div className="flex-1 min-w-0 p-5 sm:p-6 flex flex-col justify-center gap-4"
            style={{ background: `linear-gradient(135deg, ${appliance.color ?? "#6366F1"}0F 0%, transparent 60%)` }}
          >
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: appliance.color }}>
                  {appliance.category || "Appliance"}
                </p>
                <h1
                  className="font-bold leading-tight mt-1"
                  style={{ fontSize: "clamp(1.2rem, 2.4vw, 1.6rem)", color: "var(--color-text)", letterSpacing: "-0.025em" }}
                >
                  {appliance.name}
                </h1>
                <p className="text-xs mt-1" style={{ color: "var(--color-muted)" }}>
                  {[appliance.model, appliance.sku].filter(Boolean).join(" · ") || "No model number yet"}
                </p>
              </div>
              <span
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                style={{
                  backgroundColor: appliance.status === "active" ? "#D1FAE5" : appliance.status === "training" ? "#FEF3C7" : "#F1F5F9",
                  color: appliance.status === "active" ? "#047857" : appliance.status === "training" ? "#B45309" : "#475569",
                }}
              >
                {appliance.status === "active" ? "● Live" : appliance.status === "training" ? "⟳ Training" : "Draft"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleTogglePublish}
                disabled={publishing}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                style={appliance.status === "active"
                  ? { backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", color: "var(--color-sub)" }
                  : { backgroundColor: "#059669", color: "#fff" }}
                title={appliance.status === "active" ? "Move back to draft" : "Make this product live for customers"}
              >
                {appliance.status === "active" ? <EyeOff size={13} /> : <Rocket size={13} />}
                {publishing ? "Saving…" : appliance.status === "active" ? "Unpublish" : "Publish"}
              </button>
              <a
                href={`/chat/${id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: appliance.color ?? "#4F46E5" }}
                title="Open public chatbot in new tab"
              >
                <Bot size={14} />
                Open chatbot
                <ExternalLink size={11} />
              </a>
              <button
                onClick={() => setTab("overview")}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", color: "var(--color-sub)" }}
              >
                <Download size={13} />
                QR code
              </button>
              <button
                onClick={handleDeleteAppliance}
                disabled={deleting}
                className="ml-auto flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ color: "#DC2626", backgroundColor: "#FEF2F2", border: "1px solid #FECACA" }}
                title="Delete this appliance"
              >
                <Trash2 size={13} />
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">

        {/* ── Tab bar ── */}
        <TabBar
          value={tab}
          onChange={setTab}
          tabs={tabs.map(({ key, label, icon }) => ({
            value: key,
            label,
            icon,
            count: key === "documents" ? docs.length : key === "claims" ? claims.length : undefined,
          }))}
        />

        {/* ── Tab content ── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
          >

            {/* ──────────── OVERVIEW ──────────── */}
            {tab === "overview" && (
              <div className="grid lg:grid-cols-[1fr_340px] gap-6">

                {/* Stats */}
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatTile icon={QrCode}   label="QR scans"      value={appliance.scans_count ?? appliance.scans ?? 0} color={appliance.color ?? "#6366F1"} hint="Customers who opened support" />
                    <StatTile icon={FileText} label="Claims filed"  value={claims.length} color="#DC2626" hint={`${claims.filter((c) => c.status !== "resolved").length} still open`} />
                    <StatTile icon={Sparkles} label="Docs uploaded" value={docs.length} color="#7C3AED" hint={docs.length ? "The AI answers from these" : "Upload a manual to start"} />
                  </div>

                  {/* Chatbot preview */}
                  <div
                    className="rounded-2xl overflow-hidden"
                    style={{
                      border: "1px solid var(--color-border)",
                      backgroundColor: "var(--color-card)",
                      boxShadow: "var(--shadow-sm)",
                    }}
                  >
                    <div
                      className="flex items-center gap-2.5 px-4 py-3"
                      style={{ backgroundColor: botColor }}
                    >
                      <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold text-white">AI</div>
                      <div>
                        <p className="text-xs font-semibold text-white leading-none">{botName}</p>
                        <p className="text-[10px] text-white/60 flex items-center gap-1 mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" /> Online
                        </p>
                      </div>
                    </div>
                    <div className="p-4">
                      <div
                        className="rounded-xl px-3 py-2.5 text-sm leading-relaxed max-w-[90%]"
                        style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)" }}
                      >
                        {botWelcome}
                      </div>
                    </div>
                  </div>
                </div>

                {/* QR code card */}
                <div
                  className="rounded-2xl p-6 flex flex-col items-center"
                  style={{
                    backgroundColor: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>Product QR Code</p>
                  <p className="text-xs mb-5 text-center" style={{ color: "var(--color-muted)" }}>
                    Print on box. Scan → chatbot opens instantly.
                  </p>

                  <div
                    className="rounded-2xl p-4 mb-5 flex items-center justify-center min-h-[198px]"
                    style={{ border: `2px solid ${appliance.color}30`, backgroundColor: "#fff" }}
                  >
                    {qrLoading ? (
                      <p className="text-xs" style={{ color: "var(--color-muted)" }}>Loading QR…</p>
                    ) : qrImageUrl ? (
                      <img
                        src={qrImageUrl}
                        alt={`QR code for ${appliance.model}`}
                        width={170}
                        height={170}
                        className="rounded-lg"
                      />
                    ) : (
                      <p className="text-xs text-center px-4" style={{ color: "var(--color-muted)" }}>
                        QR code unavailable
                      </p>
                    )}
                  </div>

                  {qrScanUrl && isLocalOnlyUrl(qrScanUrl) && (
                    <p
                      className="text-[11px] leading-snug rounded-lg px-3 py-2 mb-4 w-full"
                      style={{ backgroundColor: "#FFFBEB", color: "#92400E", border: "1px solid #FDE68A" }}
                    >
                      This QR points to localhost, so phones can&apos;t open it. Open the dashboard from your
                      live domain or network address (e.g. http://192.168.x.x:3000), or set NEXT_PUBLIC_APP_URL.
                    </p>
                  )}

                  <div className="flex gap-2 w-full">
                    <button
                      onClick={handleCopyQR}
                      className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all"
                      style={{
                        backgroundColor: "var(--color-surface)",
                        border: "1px solid var(--color-border)",
                        color: "var(--color-sub)",
                      }}
                    >
                      {copied ? <Check size={13} /> : <Copy size={13} />}
                      {copied ? "Copied!" : "Copy link"}
                    </button>
                    <button
                      onClick={handleDownloadQR}
                      className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-white transition-all"
                      style={{ backgroundColor: appliance.color }}
                    >
                      <Download size={13} />
                      Download
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ──────────── DOCUMENTS ──────────── */}
            {tab === "documents" && (
              <div className="max-w-2xl flex flex-col gap-4">

                {/* Upload zone */}
                <div
                  className="rounded-2xl border-2 border-dashed p-8 flex flex-col items-center justify-center cursor-pointer transition-all disabled:opacity-50"
                  style={{
                    borderColor: uploadingDoc ? "var(--color-muted)" : dragging ? appliance.color : "var(--color-border-strong)",
                    backgroundColor: dragging ? appliance.color + "08" : "var(--color-card)",
                    opacity: uploadingDoc ? 0.6 : 1,
                    cursor: uploadingDoc ? "not-allowed" : "pointer",
                  }}
                  onDragOver={(e) => { if (!uploadingDoc) { e.preventDefault(); setDragging(true); } }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleFileDrop}
                  onClick={() => !uploadingDoc && fileRef.current?.click()}
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
                    style={{ backgroundColor: appliance.color + "15" }}
                  >
                    <Upload size={20} style={{ color: appliance.color }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>
                    {uploadingDoc ? "Uploading..." : "Drop PDFs here or click to browse"}
                  </p>
                  <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                    {uploadingDoc ? "Please wait..." : "Manuals, warranty terms, spare parts catalogs, error codes"}
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf"
                    multiple
                    className="hidden"
                    onChange={handleFileInput}
                  />
                </div>

                {/* Doc list */}
                <div
                  className="rounded-2xl overflow-hidden"
                  style={{
                    border: "1px solid var(--color-border)",
                    backgroundColor: "var(--color-card)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div className="px-5 py-3.5" style={{ borderBottom: "1px solid var(--color-border)" }}>
                    <p className="text-xs font-semibold" style={{ color: "var(--color-text)" }}>
                      Uploaded documents · {docs.length} files
                    </p>
                  </div>
                  {docs.map((doc, i) => {
                    const cfg = docTypeColor[doc.type] ?? { bg: "var(--color-surface)", color: "var(--color-muted)" };
                    return (
                      <motion.div
                        key={doc.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-3 px-5 py-3"
                        style={{ borderBottom: i < docs.length - 1 ? "1px solid var(--color-border)" : "none" }}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: cfg.bg }}
                        >
                          <FileText size={14} style={{ color: cfg.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{doc.name}</p>
                          <p className="text-xs" style={{ color: "var(--color-muted)" }}>
                            {doc.size} · {doc.uploadedAt}
                          </p>
                        </div>
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                          style={{ backgroundColor: cfg.bg, color: cfg.color }}
                        >
                          {doc.type}
                        </span>
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                          style={{ backgroundColor: "var(--color-success-light)", color: "var(--color-success)" }}
                        >
                          ✓ Indexed
                        </span>
                        <button
                          onClick={() => removeDoc(doc.id)}
                          className="p-1.5 rounded-lg ml-1 transition-colors"
                          style={{ color: "var(--color-muted)" }}
                          onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--color-danger)")}
                          onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--color-muted)")}
                        >
                          <Trash2 size={13} />
                        </button>
                      </motion.div>
                    );
                  })}
                  {docs.length === 0 && (
                    <p className="px-5 py-6 text-center text-sm" style={{ color: "var(--color-muted)" }}>
                      No documents uploaded yet.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ──────────── CONFIGURE BOT ──────────── */}
            {tab === "bot" && (
              <div className="grid lg:grid-cols-[1fr_320px] gap-6 max-w-4xl">

                {/* Form */}
                <div className="flex flex-col gap-5">
                  {/* Bot name */}
                  <div
                    className="rounded-2xl p-6"
                    style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}
                  >
                    <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--color-text)" }}>Bot identity</h3>
                    <div className="flex flex-col gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text)" }}>Bot name</label>
                        <input
                          type="text"
                          value={botName}
                          onChange={(e) => setBotName(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                          style={{
                            backgroundColor: "var(--color-surface)",
                            border: "1px solid var(--color-border)",
                            color: "var(--color-text)",
                            fontFamily: "var(--font-sans)",
                          }}
                          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text)" }}>Welcome message</label>
                        <textarea
                          value={botWelcome}
                          onChange={(e) => setBotWelcome(e.target.value)}
                          rows={3}
                          className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
                          style={{
                            backgroundColor: "var(--color-surface)",
                            border: "1px solid var(--color-border)",
                            color: "var(--color-text)",
                            fontFamily: "var(--font-sans)",
                          }}
                          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text)" }}>Category</label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                          style={{
                            backgroundColor: "var(--color-surface)",
                            border: "1px solid var(--color-border)",
                            color: "var(--color-text)",
                            fontFamily: "var(--font-sans)",
                          }}
                          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")}
                        >
                          <option value="">Select a category</option>
                          <option value="Refrigerator">Refrigerator</option>
                          <option value="Washing Machine">Washing Machine</option>
                          <option value="Television">Television</option>
                          <option value="Oven">Oven</option>
                          <option value="Microwave">Microwave</option>
                          <option value="Dishwasher">Dishwasher</option>
                          <option value="Air Conditioner">Air Conditioner</option>
                          <option value="Water Heater">Water Heater</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Brand color */}
                  <div
                    className="rounded-2xl p-6"
                    style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}
                  >
                    <h3 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: "var(--color-text)" }}>
                      <Palette size={14} />
                      Brand color
                    </h3>
                    <div className="flex items-center gap-4">
                      <input
                        type="color"
                        value={botColor}
                        onChange={(e) => setBotColor(e.target.value)}
                        className="w-12 h-12 rounded-xl cursor-pointer border-0 p-0.5"
                        style={{ backgroundColor: "var(--color-surface)" }}
                      />
                      <div className="flex gap-2 flex-wrap">
                        {["#4F46E5", "#0891B2", "#7C3AED", "#059669", "#DC2626", "#D97706"].map((c) => (
                          <button
                            key={c}
                            onClick={() => setBotColor(c)}
                            className="w-8 h-8 rounded-full transition-transform hover:scale-110"
                            style={{
                              backgroundColor: c,
                              outline: botColor === c ? `3px solid ${c}` : "none",
                              outlineOffset: 2,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleSaveBot}
                    disabled={savingBot}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white w-fit transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: saved ? "var(--color-success)" : appliance.color,
                      boxShadow: "var(--shadow-indigo)",
                    }}
                  >
                    {saved ? <Check size={14} /> : savingBot ? "Saving..." : <Save size={14} />}
                    {saved ? "Saved!" : savingBot ? "Saving..." : "Save changes"}
                  </button>
                </div>

                {/* Live preview */}
                <div>
                  <p className="text-xs font-semibold mb-3" style={{ color: "var(--color-muted)" }}>Live preview</p>
                  <div
                    className="rounded-2xl overflow-hidden"
                    style={{ border: "1px solid var(--color-border)", boxShadow: "var(--shadow-md)" }}
                  >
                    <div className="px-3 py-2.5 flex items-center gap-2" style={{ backgroundColor: botColor }}>
                      <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold text-white">AI</div>
                      <div>
                        <p className="text-xs font-semibold text-white leading-none">{botName || "Bot name"}</p>
                        <p className="text-[10px] text-white/60 flex items-center gap-1 mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" /> Online
                        </p>
                      </div>
                    </div>
                    <div className="p-3 flex flex-col gap-2" style={{ backgroundColor: "var(--color-card)" }}>
                      <div
                        className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                        style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)" }}
                      >
                        {botWelcome || "Welcome message will appear here…"}
                      </div>
                      <div className="flex justify-end">
                        <div
                          className="rounded-xl px-3 py-2 text-xs"
                          style={{ backgroundColor: botColor, color: "#fff" }}
                        >
                          My fridge stopped cooling.
                        </div>
                      </div>
                      <div
                        className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                        style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)" }}
                      >
                        I can see your warranty is active. Want me to file a claim now?
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-2 px-3 py-2"
                      style={{ borderTop: "1px solid var(--color-border)", backgroundColor: "var(--color-card)" }}
                    >
                      <div
                        className="flex-1 rounded-lg px-3 py-1.5 text-xs"
                        style={{ backgroundColor: "var(--color-surface)", color: "var(--color-muted)" }}
                      >
                        Ask about your appliance…
                      </div>
                      <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: botColor }}
                      >
                        <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
                          <path d="M1 7h12M7 1l6 6-6 6" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ──────────── AI KNOWLEDGE ──────────── */}
            {tab === "knowledge" && (
              <div className="max-w-4xl">
                <KnowledgePanel applianceId={id} refreshKey={knowledgeRefresh} />
                <DocTestPanel applianceId={id} />
                <ApplianceGaps applianceId={id} />
              </div>
            )}

            {/* ──────────── MAINTENANCE ──────────── */}
            {tab === "maintenance" && (
              <MaintenancePanel applianceId={id} color={appliance.color ?? "#6366F1"} />
            )}

            {/* ──────────── CLAIMS ──────────── */}
            {tab === "claims" && (
              <div className="max-w-4xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>
                    {claims.length} claim{claims.length === 1 ? "" : "s"} · {claims.filter((c) => c.status === "resolved").length} resolved
                  </p>
                  <FilterChips
                    value={claimFilter}
                    onChange={setClaimFilter}
                    options={(["all", "open", "pending", "resolved"] as const).map((f) => ({
                      value: f,
                      label: f === "all" ? "All" : claimStatusCfg[f].label,
                      count: f === "all" ? claims.length : claims.filter((c) => c.status === f).length,
                    }))}
                  />
                </div>

                <div className="rounded-2xl overflow-hidden" style={cardStyle}>
                  {visibleClaims.length === 0 ? (
                    <EmptyState
                      icon={CheckCircle2}
                      title={claims.length === 0 ? "No claims filed yet" : "No claims with this status"}
                      body={claims.length === 0 ? "Warranty claims customers file through this product's chatbot will appear here." : undefined}
                    />
                  ) : (
                    <ul>
                      {visibleClaims.map((claim, i) => {
                        const cfg = claimStatusCfg[claim.status as keyof typeof claimStatusCfg] ?? claimStatusCfg.open;
                        return (
                          <motion.li
                            key={claim.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: Math.min(i, 10) * 0.03 }}
                            className="flex items-center gap-3 px-5 py-4"
                            style={{ borderBottom: i < visibleClaims.length - 1 ? "1px solid var(--color-border)" : "none" }}
                          >
                            <Avatar name={claim.customer || "Customer"} size={36} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{claim.issue}</p>
                              <p className="text-xs truncate" style={{ color: "var(--color-muted)" }}>
                                <span className="font-mono" style={{ color: "var(--color-primary)" }}>
                                  #{String(claim.id).slice(0, 8).toUpperCase()}
                                </span>
                                {" · "}{claim.customer || "Unknown customer"}{claim.filedAt ? ` · ${claim.filedAt}` : ""}
                              </p>
                            </div>
                            <StatusPill label={cfg.label} color={cfg.color} bg={cfg.bg} icon={cfg.icon} />
                          </motion.li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
