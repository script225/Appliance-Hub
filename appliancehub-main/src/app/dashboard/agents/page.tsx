"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Plus, Star, Phone, Mail, MapPin, Trash2, Edit3, CheckCircle2, Globe, MessageCircle } from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";
import {
  Panel, StatTile, StatGrid, SearchBox, FilterChips, StatusPill, Avatar,
  EmptyState, Drawer, FieldLabel, cardStyle,
} from "@/components/dashboard/ui";
import { apiClient } from "@/lib/api-client";

interface Agent {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  photo_url?: string;
  specializations: string[];
  service_areas: string[];
  is_active: boolean;
  is_marketplace: boolean;
  rating: number;
  total_jobs: number;
  bio?: string;
}

const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
const inputStyle = { background: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" } as const;

const BLANK: Omit<Agent, "id" | "rating" | "total_jobs"> = {
  name: "", email: "", phone: "", whatsapp: "", photo_url: "",
  specializations: [], service_areas: [],
  is_active: true, is_marketplace: false, bio: "",
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Agent | null>(null);
  const [form, setForm] = useState<any>({ ...BLANK });
  const [saving, setSaving] = useState(false);
  const [specInput, setSpecInput] = useState("");
  const [areaInput, setAreaInput] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"all" | "active" | "marketplace" | "inactive">("all");

  const user = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("ah_user") ?? "{}") : {};
  const bid = user.business_id;

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const data = await (apiClient as any).getAgents(bid);
      setAgents(data ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const openNew = () => { setForm({ ...BLANK }); setEditing(null); setShowForm(true); setSpecInput(""); setAreaInput(""); };
  const openEdit = (a: Agent) => {
    setForm({ ...a }); setEditing(a); setShowForm(true);
    setSpecInput(a.specializations?.join(", ") ?? "");
    setAreaInput(a.service_areas?.join(", ") ?? "");
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        business_id: bid,
        specializations: specInput.split(",").map((s: string) => s.trim()).filter(Boolean),
        service_areas: areaInput.split(",").map((s: string) => s.trim()).filter(Boolean),
      };
      if (editing) {
        const res = await (apiClient as any).updateAgent(editing.id, payload);
        setAgents(prev => prev.map(a => a.id === editing.id ? res : a));
      } else {
        const res = await (apiClient as any).createAgent(payload);
        setAgents(prev => [res, ...prev]);
      }
      setShowForm(false);
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const remove = async (agentId: string) => {
    if (!confirm("Deactivate this agent?")) return;
    try {
      await (apiClient as any).deleteAgent(agentId);
      setAgents(prev => prev.filter(a => a.id !== agentId));
    } catch (e) { console.error(e); }
  };

  const activeCount = agents.filter((a) => a.is_active).length;
  const totalJobs = agents.reduce((n, a) => n + (Number(a.total_jobs) || 0), 0);
  const avgRating = agents.length
    ? (agents.reduce((n, a) => n + Number(a.rating || 0), 0) / agents.length).toFixed(1)
    : "—";
  const q = search.trim().toLowerCase();
  const visible = agents.filter((a) => {
    if (view === "active" && !a.is_active) return false;
    if (view === "inactive" && a.is_active) return false;
    if (view === "marketplace" && !a.is_marketplace) return false;
    if (!q) return true;
    return [a.name, a.email, ...(a.specializations ?? []), ...(a.service_areas ?? [])]
      .some((v) => v?.toLowerCase().includes(q));
  });

  const Stars = ({ val }: { val: number }) => (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} size={11} fill={i <= Math.round(Number(val)) ? "#F59E0B" : "transparent"} color="#F59E0B" />
      ))}
    </div>
  );

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>

      <PageHeader
        icon={Users}
        title="Field Agents"
        subtitle="Your technicians and marketplace agents — who's available, where, and how they're rated."
        color="#0D9488"
        actions={
          <button onClick={openNew} className={primaryButton} style={primaryButtonStyle}>
            <Plus size={15} /> Add agent
          </button>
        }
      />

      <StatGrid cols={4}>
        <StatTile icon={Users}        label="Agents"      value={agents.length} color="#0D9488" delay={0.05} />
        <StatTile icon={CheckCircle2} label="Active"      value={activeCount} color="#059669" hint={`${agents.length - activeCount} inactive`} delay={0.1} />
        <StatTile icon={Globe}        label="Marketplace" value={agents.filter((a) => a.is_marketplace).length} color="#0891B2" delay={0.15} />
        <StatTile icon={Star}         label="Avg rating"  value={avgRating} color="#D97706" hint={`${totalJobs} jobs done`} delay={0.2} />
      </StatGrid>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-5">
        <SearchBox value={search} onChange={setSearch} placeholder="Search name, skill or area…" className="lg:w-80" />
        <FilterChips
          value={view}
          onChange={setView}
          options={[
            { value: "all", label: "All", count: agents.length },
            { value: "active", label: "Active", count: activeCount },
            { value: "marketplace", label: "Marketplace", count: agents.filter((a) => a.is_marketplace).length },
            { value: "inactive", label: "Inactive", count: agents.length - activeCount },
          ]}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => <div key={i} className="h-64 rounded-2xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />)}
        </div>
      ) : agents.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Users}
            title="No agents yet"
            body="Add your first field technician so repair jobs from the chatbot can be dispatched."
            action={<button onClick={openNew} className={primaryButton} style={primaryButtonStyle}><Plus size={15} /> Add agent</button>}
          />
        </Panel>
      ) : visible.length === 0 ? (
        <Panel><EmptyState icon={Users} title="No agents match" body="Try another filter or search term." /></Panel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((agent, i) => (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.04 }}
              whileHover={{ y: -3 }}
              className="rounded-2xl overflow-hidden flex flex-col"
              style={{ ...cardStyle, opacity: agent.is_active ? 1 : 0.75 }}
            >
              {/* Cover band */}
              <div
                className="h-16 relative"
                style={{ background: agent.is_marketplace ? "linear-gradient(135deg,#0891B2,#22D3EE)" : "var(--scana-gradient)" }}
              >
                <div className="absolute top-3 right-3 flex gap-1.5">
                  <button onClick={() => openEdit(agent)} className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/20 hover:bg-white/35 text-white" title="Edit">
                    <Edit3 size={13} />
                  </button>
                  <button onClick={() => remove(agent.id)} className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/20 hover:bg-white/35 text-white" title="Deactivate">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="px-5 pb-5 -mt-8 flex-1 flex flex-col">
                <div className="flex items-end gap-3">
                  <span className="rounded-full p-1" style={{ backgroundColor: "var(--color-card)" }}>
                    <Avatar name={agent.name} src={agent.photo_url} size={56} />
                  </span>
                  <div className="pb-1 flex flex-wrap gap-1.5">
                    <StatusPill
                      label={agent.is_active ? "Active" : "Inactive"}
                      color={agent.is_active ? "#047857" : "#B91C1C"}
                      bg={agent.is_active ? "#D1FAE5" : "#FEE2E2"}
                    />
                    {agent.is_marketplace && <StatusPill label="Marketplace" color="#0E7490" bg="#CFFAFE" icon={Globe} />}
                  </div>
                </div>

                <p className="font-bold mt-2" style={{ color: "var(--color-text)" }}>{agent.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Stars val={agent.rating} />
                  <span className="text-xs" style={{ color: "var(--color-muted)" }}>
                    {Number(agent.rating).toFixed(1)} · {agent.total_jobs} job{agent.total_jobs === 1 ? "" : "s"}
                  </span>
                </div>

                {agent.bio && <p className="text-xs mt-2 line-clamp-2" style={{ color: "var(--color-sub)" }}>{agent.bio}</p>}

                <p className="flex items-center gap-1.5 text-xs mt-3" style={{ color: "var(--color-muted)" }}>
                  <MapPin size={12} /> <span className="truncate">{agent.service_areas?.join(", ") || "All areas"}</span>
                </p>

                {agent.specializations?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {agent.specializations.slice(0, 4).map((s) => (
                      <span key={s} className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                        style={{ background: "var(--color-primary-light)", color: "var(--color-primary-dark)" }}>
                        {s}
                      </span>
                    ))}
                    {agent.specializations.length > 4 && (
                      <span className="text-[11px] px-2 py-0.5" style={{ color: "var(--color-muted)" }}>+{agent.specializations.length - 4}</span>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 mt-auto pt-4">
                  {[
                    { icon: Phone, label: "Call", href: agent.phone ? `tel:${agent.phone}` : undefined },
                    { icon: MessageCircle, label: "WhatsApp", href: (agent.whatsapp || agent.phone) ? `https://wa.me/${(agent.whatsapp || agent.phone).replace(/\D/g, "")}` : undefined },
                    { icon: Mail, label: "Email", href: agent.email ? `mailto:${agent.email}` : undefined },
                  ].map(({ icon: Icon, label, href }) => (
                    <a
                      key={label}
                      href={href}
                      target={label === "WhatsApp" ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      aria-disabled={!href}
                      className={`flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-semibold transition-colors ${href ? "hover:bg-[var(--color-primary-light)]" : "pointer-events-none opacity-40"}`}
                      style={{ border: "1px solid var(--color-border)", color: "var(--color-sub)" }}
                    >
                      <Icon size={14} />
                      {label}
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Form drawer */}
      <AnimatePresence>
        {showForm && (
          <Drawer
            open
            onClose={() => setShowForm(false)}
            icon={editing ? Edit3 : Plus}
            color="#0D9488"
            title={editing ? `Edit ${editing.name}` : "Add an agent"}
            subtitle="Technicians you can dispatch to repair jobs"
          >
            <div className="rounded-2xl p-4 space-y-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Contact</FieldLabel>
              {[
                { label: "Full name *", key: "name", type: "text", placeholder: "Ravi Kumar" },
                { label: "Email *", key: "email", type: "email", placeholder: "ravi@example.com" },
                { label: "Phone", key: "phone", type: "tel", placeholder: "+91 98765 43210" },
                { label: "WhatsApp", key: "whatsapp", type: "tel", placeholder: "Leave blank to use phone" },
                { label: "Photo URL", key: "photo_url", type: "url", placeholder: "https://…" },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>{label}</label>
                  <input
                    type={type}
                    value={form[key] ?? ""}
                    placeholder={placeholder}
                    onChange={(e) => setForm((f: any) => ({ ...f, [key]: e.target.value }))}
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
              ))}
            </div>

            <div className="rounded-2xl p-4 space-y-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Work</FieldLabel>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Specializations</label>
                <input value={specInput} onChange={(e) => setSpecInput(e.target.value)}
                  placeholder="Washing Machine, Refrigerator, AC" className={inputClass} style={inputStyle} />
                <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>Separate with commas</p>
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Service areas</label>
                <input value={areaInput} onChange={(e) => setAreaInput(e.target.value)}
                  placeholder="Mumbai, Pune, 400001" className={inputClass} style={inputStyle} />
                <p className="text-[11px] mt-1" style={{ color: "var(--color-muted)" }}>Cities or PIN codes, separated with commas</p>
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Bio</label>
                <textarea value={form.bio ?? ""} onChange={(e) => setForm((f: any) => ({ ...f, bio: e.target.value }))}
                  rows={3} className={`${inputClass} resize-none`} style={inputStyle} placeholder="8 years servicing front-load washers…" />
              </div>
            </div>

            <div className="rounded-2xl p-4 space-y-3" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              {[
                { key: "is_active", label: "Active", hint: "Can be assigned new jobs" },
                { key: "is_marketplace", label: "List in marketplace", hint: "Visible to customers outside your own service network" },
              ].map(({ key, label, hint }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setForm((f: any) => ({ ...f, [key]: !f[key] }))}
                  className="w-full flex items-center gap-3 text-left cursor-pointer"
                >
                  <span className="w-10 h-6 rounded-full relative transition-colors shrink-0"
                    style={{ background: form[key] ? "var(--color-primary)" : "var(--color-border-strong)" }}>
                    <span className="w-4.5 h-4.5 rounded-full bg-white absolute top-[3px] transition-all"
                      style={{ width: 18, height: 18, left: form[key] ? 19 : 3, boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
                  </span>
                  <span>
                    <span className="block text-sm font-medium" style={{ color: "var(--color-text)" }}>{label}</span>
                    <span className="block text-[11px]" style={{ color: "var(--color-muted)" }}>{hint}</span>
                  </span>
                </button>
              ))}
            </div>

            <button onClick={save} disabled={saving || !form.name || !form.email}
              className="w-full py-3 rounded-xl text-sm font-bold text-white transition-opacity disabled:opacity-60"
              style={{ background: "var(--scana-gradient)" }}>
              {saving ? "Saving…" : editing ? "Save changes" : "Add agent"}
            </button>
          </Drawer>
        )}
      </AnimatePresence>
    </div>
  );
}
