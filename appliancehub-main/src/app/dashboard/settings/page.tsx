"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Building2, Users, Bell, Key, Shield,
  Plus, Trash2, Copy, Check, Eye, EyeOff, Save, Loader, Settings
} from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";
import { Avatar } from "@/components/dashboard/ui";
import { useAuth } from "@/lib/hooks";
import { api } from "@/lib/api-client";

const TABS = [
  { key: "company",       label: "Company",        icon: Building2, desc: "Profile and plan"        },
  { key: "team",          label: "Team",           icon: Users,     desc: "Members and invites"     },
  { key: "notifications", label: "Notifications",  icon: Bell,      desc: "What we email you about" },
  { key: "api",           label: "API & Webhooks", icon: Key,       desc: "Keys and event delivery" },
] as const;
type Tab = typeof TABS[number]["key"];

const NOTIF_GROUPS = [
  {
    title: "Claims",
    items: [
      { key: "n1", label: "New warranty claim filed",      desc: "Receive an email whenever a customer files a claim." },
      { key: "n2", label: "Claim resolved by AI",          desc: "Notify when the chatbot successfully resolves a claim." },
      { key: "n3", label: "Claim escalated to human",      desc: "Alert when AI cannot handle a claim and escalates it." },
    ],
  },
  {
    title: "Products",
    items: [
      { key: "n4", label: "AI training complete",          desc: "Notify when a product's chatbot finishes indexing PDFs." },
      { key: "n5", label: "New PDF uploaded",              desc: "Confirm each successful document upload." },
    ],
  },
  {
    title: "Account",
    items: [
      { key: "n6", label: "Weekly digest email",           desc: "Summary of scans, claims and resolutions every Monday." },
      { key: "n7", label: "Billing & plan changes",        desc: "Invoices and plan upgrade / downgrade notifications." },
    ],
  },
];

// ── Toggle switch ─────────────────────────────────────────────────────
function Toggle({ on, onChange, disabled }: { on: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onChange}
      disabled={disabled}
      className="relative w-10 h-5.5 rounded-full transition-colors shrink-0"
      style={{
        backgroundColor: on ? "var(--color-primary)" : "var(--color-border-strong)",
        width: 40, height: 22,
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      <span
        className="absolute top-0.5 rounded-full bg-white transition-all"
        style={{
          width: 18, height: 18,
          left: on ? 20 : 2,
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }}
      />
    </button>
  );
}

// ── Page ─────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { user } = useAuth();
  const businessId = user?.business_id;

  const [tab, setTab] = useState<Tab>("company");
  const [pageLoading, setPageLoading] = useState(true);

  // Company state
  const [companyName, setCompanyName] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [plan, setPlan] = useState<any>(null);
  const [savingCompany, setSavingCompany] = useState(false);

  // Team state
  const [team, setTeam] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("viewer");
  const [inviting, setInviting] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);

  // Notifications state
  const [notifs, setNotifs] = useState<Record<string, boolean>>({
    n1: true, n2: true, n3: true, n4: true, n5: false, n6: true, n7: true
  });
  const [savingNotif, setSavingNotif] = useState<string | null>(null);

  // API & Webhooks state
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookActive, setWebhookActive] = useState(false);
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // LOAD ALL DATA
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!businessId || !user?.id) {
      setPageLoading(false);
      return;
    }
    loadAllData();
  }, [businessId, user?.id]);

  const loadAllData = async () => {
    try {
      setPageLoading(true);

      // Fetch all data in parallel
      const [bizRes, teamRes, notifRes, keyRes, webhookRes, planRes] = await Promise.allSettled([
        api.businesses.getById(businessId!),
        api.businesses.getUsers(businessId!),
        api.userSettings.getNotificationSettings(user!.id),
        api.businesses.getApiKey(businessId!),
        api.businesses.getWebhook(businessId!),
        api.businesses.getPlan(businessId!),
      ]);

      // Company
      if (bizRes.status === "fulfilled" && bizRes.value.data) {
        const biz = bizRes.value.data as any;
        setCompanyName(biz.name || "");
        setCompanyEmail(biz.email || "");
        setWebsite(biz.website || "");
      }

      // Team
      if (teamRes.status === "fulfilled" && teamRes.value.data) {
        setTeam(Array.isArray(teamRes.value.data) ? teamRes.value.data : []);
      }

      // Notifications
      if (notifRes.status === "fulfilled" && notifRes.value.data) {
        setNotifs(notifRes.value.data as any);
      }

      // API Key
      if (keyRes.status === "fulfilled" && keyRes.value.data) {
        setApiKey((keyRes.value.data as any).key || "");
      }

      // Webhook
      if (webhookRes.status === "fulfilled" && webhookRes.value.data) {
        const wh = webhookRes.value.data as any;
        setWebhookUrl(wh.url || "");
        setWebhookActive(wh.active ?? true);
      }

      // Plan
      if (planRes.status === "fulfilled" && planRes.value.data) {
        setPlan(planRes.value.data);
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setPageLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // HANDLERS - COMPANY
  // ─────────────────────────────────────────────────────────────

  const handleSaveCompany = async () => {
    if (!companyName || !companyEmail) {
      alert("Company name and email are required");
      return;
    }

    try {
      setSavingCompany(true);
      await api.businesses.update(businessId!, {
        name: companyName,
        email: companyEmail,
        website: website,
      });
      alert("Company details saved!");
    } catch (error) {
      console.error("Save company failed:", error);
      alert("Failed to save: " + (error instanceof Error ? error.message : "Error"));
    } finally {
      setSavingCompany(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // HANDLERS - TEAM
  // ─────────────────────────────────────────────────────────────

  const handleInviteUser = async () => {
    if (!inviteEmail) {
      alert("Email is required");
      return;
    }

    try {
      setInviting(true);
      await api.businesses.inviteUser(businessId!, { email: inviteEmail, role: inviteRole });
      setInviteEmail("");
      setInviteRole("viewer");
      alert("Invitation sent!");
      await loadAllData();
    } catch (error) {
      console.error("Invite failed:", error);
      alert("Failed to invite: " + (error instanceof Error ? error.message : "Error"));
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    if (!confirm("Are you sure you want to remove this user?")) return;

    try {
      setRemovingUserId(userId);
      await api.businesses.removeUser(businessId!, userId);
      await loadAllData();
    } catch (error) {
      console.error("Remove user failed:", error);
      alert("Failed to remove user");
    } finally {
      setRemovingUserId(null);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // HANDLERS - NOTIFICATIONS
  // ─────────────────────────────────────────────────────────────

  const handleNotificationChange = async (key: string) => {
    const updated = { ...notifs, [key]: !notifs[key] };
    setNotifs(updated);

    try {
      setSavingNotif(key);
      await api.userSettings.updateNotificationSettings(user!.id, updated);
    } catch (error) {
      console.error("Save notifications failed:", error);
      alert("Failed to update notification");
      // Revert on error
      setNotifs(notifs);
    } finally {
      setSavingNotif(null);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // HANDLERS - API & WEBHOOKS
  // ─────────────────────────────────────────────────────────────

  const handleCopyKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerateKey = async () => {
    if (!confirm("Regenerate API key? The old key will stop working.")) return;

    try {
      const result = await api.businesses.regenerateApiKey(businessId!);
      const keyData = result.data as any;
      if (keyData?.key) {
        setApiKey(keyData.key);
        alert("API key regenerated!");
      }
    } catch (error) {
      console.error("Regenerate key failed:", error);
      alert("Failed to regenerate key");
    }
  };

  const handleSaveWebhook = async () => {
    if (!webhookUrl) {
      alert("Webhook URL is required");
      return;
    }

    try {
      setSavingWebhook(true);
      await api.businesses.updateWebhook(businessId!, {
        url: webhookUrl,
        active: webhookActive,
      });
      alert("Webhook saved!");
    } catch (error) {
      console.error("Save webhook failed:", error);
      alert("Failed to save webhook");
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleTestWebhook = async () => {
    try {
      setTestingWebhook(true);
      const result = await api.businesses.testWebhook(businessId!, "claim.created");
      alert("Test event sent! Status: " + ((result.data as any)?.status_code || "OK"));
    } catch (error) {
      console.error("Test webhook failed:", error);
      alert("Failed to send test event");
    } finally {
      setTestingWebhook(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex items-center justify-center">
        <div className="text-center">
          <Loader className="animate-spin mx-auto mb-2" />
          <p style={{ color: "var(--color-muted)" }}>Loading settings...</p>
        </div>
      </div>
    );
  }

  if (!businessId) {
    return <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8">No business found</div>;
  }

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>

      <PageHeader
        icon={Settings}
        title="Settings"
        subtitle="Manage your company account, team and integrations."
        color="#475569"
      />

      <div className="grid lg:grid-cols-[240px_1fr] gap-6">

        {/* Sidebar tabs */}
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 pb-1 lg:pb-0 lg:overflow-visible">
          <nav
            className="flex lg:flex-col gap-1 w-max lg:w-auto p-1.5 lg:p-2 rounded-2xl"
            style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}
          >
            {TABS.map(({ key, label, icon: Icon, desc }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors whitespace-nowrap cursor-pointer hover:bg-[var(--color-bg)]"
                  style={{ backgroundColor: active ? "var(--color-primary-light)" : undefined }}
                >
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: active ? "var(--scana-gradient)" : "var(--color-surface)" }}
                  >
                    <Icon size={15} style={{ color: active ? "#FFFFFF" : "var(--color-muted)" }} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold" style={{ color: active ? "var(--color-primary-dark)" : "var(--color-text)" }}>{label}</span>
                    <span className="hidden lg:block text-[11px]" style={{ color: "var(--color-muted)" }}>{desc}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="flex flex-col gap-5 max-w-2xl"
        >

          {/* ── COMPANY ── */}
          {tab === "company" && (
            <>
              <div className="rounded-2xl p-6"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                <h2 className="text-sm font-semibold mb-5" style={{ color: "var(--color-text)" }}>Company profile</h2>

                <div className="flex items-center gap-4 mb-5">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-2xl"
                    style={{ background: "var(--scana-gradient)", boxShadow: "var(--shadow-indigo)" }}>
                    {companyName.slice(0, 1).toUpperCase() || "?"}
                  </div>
                  <div>
                    <button className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-all"
                      style={{ backgroundColor: "var(--color-surface)", color: "var(--color-sub)", border: "1px solid var(--color-border)" }}>
                      Upload logo
                    </button>
                    <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>
                      PNG or SVG, max 2 MB
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text)" }}>Company name</label>
                    <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Your company"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text)", fontFamily: "var(--font-sans)" }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                      onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text)" }}>Support email</label>
                    <input type="email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} placeholder="support@company.com"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text)", fontFamily: "var(--font-sans)" }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                      onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")} />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--color-text)" }}>Website</label>
                    <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://company.com"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text)", fontFamily: "var(--font-sans)" }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                      onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")} />
                  </div>
                </div>
              </div>

              {/* Plan */}
              {plan && (
                <div className="rounded-2xl p-6"
                  style={{ background: "linear-gradient(135deg, #EEF2FF, #FCE7F3)", border: "1px solid #E0E7FF", boxShadow: "var(--shadow-sm)" }}>
                  <h2 className="text-sm font-semibold mb-4" style={{ color: "var(--color-text)" }}>Current plan</h2>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm" style={{ color: "var(--color-text)" }}>{plan.name}</span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: "var(--color-primary-light)", color: "var(--color-primary)" }}>
                          Active
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: "var(--color-sub)" }}>
                        ${plan.price}/{plan.billing_period} · {plan.max_skus} SKUs
                      </p>
                    </div>
                    <Link href="/pricing" className={primaryButton} style={primaryButtonStyle}>
                      Upgrade
                    </Link>
                  </div>
                </div>
              )}

              <button onClick={handleSaveCompany} disabled={savingCompany}
                className={`${primaryButton} w-fit disabled:opacity-60`}
                style={primaryButtonStyle}>
                {savingCompany ? <Loader size={14} className="animate-spin" /> : <Save size={14} />}
                {savingCompany ? "Saving..." : "Save changes"}
              </button>
            </>
          )}

          {/* ── TEAM ── */}
          {tab === "team" && (
            <>
              <div className="rounded-2xl overflow-hidden"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                <div className="px-6 py-4 flex items-center justify-between"
                  style={{ borderBottom: "1px solid var(--color-border)" }}>
                  <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>
                    Team members · {team.length}
                  </p>
                </div>
                {team.length === 0 ? (
                  <div className="px-6 py-8 text-center">
                    <p style={{ color: "var(--color-muted)" }}>No team members yet</p>
                  </div>
                ) : (
                  team.map((m, i) => (
                    <div key={m.id} className="flex items-center gap-3 px-6 py-4"
                      style={{ borderBottom: i < team.length - 1 ? "1px solid var(--color-border)" : "none" }}>
                      <Avatar name={m.name || m.email} size={36} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{m.name}</p>
                        <p className="text-xs" style={{ color: "var(--color-muted)" }}>{m.email}</p>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full capitalize"
                        style={{
                          backgroundColor: m.role === "owner" ? "var(--color-primary-light)" : "var(--color-surface)",
                          color: m.role === "owner" ? "var(--color-primary)" : "var(--color-sub)",
                        }}>
                        {m.role}
                      </span>
                      {m.role !== "owner" && (
                        <button onClick={() => handleRemoveUser(m.id)} disabled={removingUserId === m.id}
                          className="p-1.5 rounded-lg transition-colors ml-1"
                          style={{ color: "var(--color-muted)" }}
                          onMouseEnter={(e) => !removingUserId && ((e.currentTarget as HTMLButtonElement).style.color = "var(--color-danger)")}
                          onMouseLeave={(e) => !removingUserId && ((e.currentTarget as HTMLButtonElement).style.color = "var(--color-muted)")}>
                          {removingUserId === m.id ? <Loader size={13} className="animate-spin" /> : <Trash2 size={13} />}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Invite form */}
              <div className="rounded-2xl p-6"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                <h2 className="text-sm font-semibold mb-4" style={{ color: "var(--color-text)" }}>Invite team member</h2>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="flex-1 px-3.5 py-2.5 rounded-xl text-sm outline-none"
                    style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text)", fontFamily: "var(--font-sans)" }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")} />
                  <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}
                    className="px-3 py-2.5 rounded-xl text-sm outline-none"
                    style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text)", fontFamily: "var(--font-sans)" }}>
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button onClick={handleInviteUser} disabled={inviting}
                    className={`${primaryButton} justify-center shrink-0 disabled:opacity-60`}
                    style={primaryButtonStyle}>
                    {inviting ? <Loader size={14} className="animate-spin" /> : <Plus size={14} />}
                    {inviting ? "Sending…" : "Send invite"}
                  </button>
                </div>
                <p className="text-xs mt-3" style={{ color: "var(--color-muted)" }}>
                  They'll receive an email invitation with a link to join your workspace.
                </p>
              </div>
            </>
          )}

          {/* ── NOTIFICATIONS ── */}
          {tab === "notifications" && (
            <>
              {NOTIF_GROUPS.map((group) => (
                <div key={group.title} className="rounded-2xl overflow-hidden"
                  style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                  <div className="px-6 py-3.5" style={{ borderBottom: "1px solid var(--color-border)", background: "linear-gradient(90deg, var(--color-primary-light), transparent)" }}>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-muted)" }}>
                      {group.title}
                    </p>
                  </div>
                  {group.items.map((item, i) => (
                    <div key={item.key} className="flex items-center gap-4 px-6 py-4"
                      style={{ borderBottom: i < group.items.length - 1 ? "1px solid var(--color-border)" : "none" }}>
                      <div className="flex-1">
                        <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{item.label}</p>
                        <p className="text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>{item.desc}</p>
                      </div>
                      <Toggle on={notifs[item.key] ?? false}
                        onChange={() => handleNotificationChange(item.key)}
                        disabled={savingNotif === item.key} />
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}

          {/* ── API ── */}
          {tab === "api" && (
            <>
              {/* API Key */}
              <div className="rounded-2xl p-6"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                <h2 className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>API key</h2>
                <p className="text-xs mb-4" style={{ color: "var(--color-muted)" }}>
                  Use this key to authenticate API requests. Keep it secret.
                </p>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl"
                    style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
                    <Key size={13} style={{ color: "var(--color-muted)" }} />
                    <code className="text-xs flex-1 truncate" style={{ color: "var(--color-text)", fontFamily: "monospace" }}>
                      {showKey ? apiKey : apiKey.replace(/[a-z0-9]/g, "•")}
                    </code>
                  </div>
                  <button onClick={() => setShowKey((v) => !v)}
                    className="px-3 py-2.5 rounded-xl text-xs font-medium"
                    style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-sub)" }}>
                    {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button onClick={handleCopyKey}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold"
                    style={{
                      backgroundColor: copied ? "var(--color-success-light)" : "var(--color-primary-light)",
                      color: copied ? "var(--color-success)" : "var(--color-primary)",
                      border: `1px solid ${copied ? "#A7F3D0" : "#C7D2FE"}`,
                    }}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <button onClick={handleRegenerateKey}
                  className="mt-3 text-xs font-medium"
                  style={{ color: "var(--color-danger)" }}>
                  Regenerate key
                </button>
              </div>

              {/* Webhook */}
              <div className="rounded-2xl p-6"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                <h2 className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>Webhook URL</h2>
                <p className="text-xs mb-4" style={{ color: "var(--color-muted)" }}>
                  Scana will POST claim events to this endpoint in real time.
                </p>
                <input type="url" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://your-domain.com/webhook"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none mb-3"
                  style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-text)", fontFamily: "var(--font-sans)" }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")} />
                <div className="flex items-center gap-3 mb-4">
                  <Toggle on={webhookActive} onChange={() => setWebhookActive((v) => !v)} />
                  <span className="text-sm" style={{ color: "var(--color-sub)" }}>
                    {webhookActive ? "Delivering events" : "Paused"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button onClick={handleSaveWebhook} disabled={savingWebhook}
                    className={`${primaryButton} disabled:opacity-60`}
                    style={primaryButtonStyle}>
                    {savingWebhook ? <Loader size={12} className="animate-spin" /> : <Save size={12} />}
                    {savingWebhook ? "Saving..." : "Save URL"}
                  </button>
                  <button onClick={handleTestWebhook} disabled={testingWebhook}
                    className="px-4 py-2 rounded-xl text-xs font-semibold"
                    style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-sub)", cursor: testingWebhook ? "not-allowed" : "pointer" }}>
                    {testingWebhook ? "Sending..." : "Send test event"}
                  </button>
                </div>
              </div>

              {/* Events reference */}
              <div className="rounded-2xl overflow-hidden"
                style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)" }}>
                <div className="px-6 py-4" style={{ borderBottom: "1px solid var(--color-border)", background: "linear-gradient(90deg, var(--color-primary-light), transparent)" }}>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-muted)" }}>Webhook events</p>
                </div>
                {[
                  { event: "claim.created",  desc: "Customer files a new warranty claim"  },
                  { event: "claim.resolved", desc: "AI resolves a claim automatically"    },
                  { event: "claim.escalated", desc: "Claim escalated to human agent"       },
                  { event: "qr.scanned",     desc: "Customer scans a product QR code"     },
                  { event: "doc.indexed",    desc: "PDF uploaded and indexed by AI"        },
                ].map((e, i, arr) => (
                  <div key={e.event} className="flex items-center gap-4 px-6 py-3"
                    style={{ borderBottom: i < arr.length - 1 ? "1px solid var(--color-border)" : "none" }}>
                    <code className="text-xs font-mono px-2 py-0.5 rounded"
                      style={{ backgroundColor: "var(--color-surface)", color: "var(--color-primary)" }}>
                      {e.event}
                    </code>
                    <p className="text-xs" style={{ color: "var(--color-sub)" }}>{e.desc}</p>
                  </div>
                ))}
              </div>
            </>
          )}

        </motion.div>
      </div>
    </div>
  );
}
