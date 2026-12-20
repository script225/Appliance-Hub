"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Wrench, Clock, CheckCircle2, XCircle, User, Phone, MapPin,
  Calendar, DollarSign, ChevronRight, Star, RefreshCw, Activity,
} from "lucide-react";
import { PageHeader, secondaryButton, secondaryButtonStyle } from "@/components/dashboard/page-header";
import { apiClient } from "@/lib/api-client";
import {
  Panel, StatTile, StatGrid, SearchBox, FilterChips, StatusPill, Avatar,
  EmptyState, LoadingRows, Drawer, FieldLabel,
} from "@/components/dashboard/ui";
import { TechnicianBrief } from "@/components/dashboard/insight-panels";

type RepairStatus = "pending" | "assigned" | "in_progress" | "completed" | "cancelled";

interface RepairRequest {
  id: string;
  appliance_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address: string;
  customer_city: string;
  issue_description: string;
  status: RepairStatus;
  repair_cost: number | null;
  scheduled_date: string | null;
  completed_date: string | null;
  created_at: string;
  agent?: { id: string; name: string; phone: string; rating: number; photo_url?: string };
}

const STATUS_META: Record<RepairStatus, { label: string; color: string; bg: string; Icon: any }> = {
  pending:     { label: "Pending",     color: "#D97706", bg: "rgba(217,119,6,0.09)",   Icon: Clock },
  assigned:    { label: "Assigned",    color: "#4F46E5", bg: "rgba(79,70,229,0.09)",   Icon: User },
  in_progress: { label: "In Progress", color: "#0891B2", bg: "rgba(8,145,178,0.09)",   Icon: Activity },
  completed:   { label: "Completed",   color: "#059669", bg: "rgba(5,150,105,0.09)",   Icon: CheckCircle2 },
  cancelled:   { label: "Cancelled",   color: "#DC2626", bg: "rgba(220,38,38,0.09)",   Icon: XCircle },
};

const STATUS_FLOW: RepairStatus[] = ["pending", "assigned", "in_progress", "completed"];

export default function RepairJobsPage() {
  const [requests, setRequests] = useState<RepairRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<RepairStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<RepairRequest | null>(null);
  const [agents, setAgents] = useState<any[]>([]);
  const [updating, setUpdating] = useState(false);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const user = JSON.parse(localStorage.getItem("ah_user") ?? "{}");
      const bid = user.business_id;
      if (!bid) return;
      const [reqs, agts, st] = await Promise.all([
        (apiClient as any).getRepairRequests(bid),
        (apiClient as any).getAgents(bid),
        (apiClient as any).getRepairStats(bid),
      ]);
      setRequests(reqs ?? []);
      setAgents(agts ?? []);
      setStats(st);
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  };

  const filtered = requests.filter(r => {
    if (filter !== "all" && r.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return r.customer_name.toLowerCase().includes(q) ||
        r.issue_description.toLowerCase().includes(q) ||
        r.customer_city?.toLowerCase().includes(q);
    }
    return true;
  });

  const counts = (Object.keys(STATUS_META) as RepairStatus[]).reduce(
    (acc, k) => ({ ...acc, [k]: requests.filter((r) => r.status === k).length }),
    {} as Record<RepairStatus, number>,
  );

  const assignAgent = async (requestId: string, agentId: string) => {
    setUpdating(true);
    try {
      const res = await (apiClient as any).assignRepairAgent(requestId, { agent_id: agentId });
      setRequests(prev => prev.map(r => r.id === requestId ? { ...r, ...res } : r));
      if (selected?.id === requestId) setSelected(res);
    } catch (e) { console.error(e); }
    finally { setUpdating(false); }
  };

  const updateStatus = async (requestId: string, status: RepairStatus, cost?: number) => {
    setUpdating(true);
    try {
      const res = await (apiClient as any).updateRepairStatus(requestId, { status, repair_cost: cost });
      setRequests(prev => prev.map(r => r.id === requestId ? { ...r, ...res } : r));
      if (selected?.id === requestId) setSelected(res);
    } catch (e) { console.error(e); }
    finally { setUpdating(false); }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>

      <PageHeader
        icon={Wrench}
        title="Repair Jobs"
        subtitle="Track technician dispatch, job status and repair costs."
        color="#D97706"
        actions={
          <button onClick={load} className={secondaryButton} style={secondaryButtonStyle}>
            <RefreshCw size={14} /> Refresh
          </button>
        }
      />

      <StatGrid cols={5}>
        <StatTile icon={Wrench}       label="Total jobs"  value={stats?.total ?? requests.length} color="#6366F1" delay={0.05} />
        <StatTile icon={Clock}        label="Pending"     value={counts.pending}     color="#D97706" hint="Waiting for a technician" delay={0.1} />
        <StatTile icon={Activity}     label="In progress" value={counts.assigned + counts.in_progress} color="#0891B2" delay={0.15} />
        <StatTile icon={CheckCircle2} label="Completed"   value={counts.completed}   color="#059669" delay={0.2} />
        <StatTile icon={DollarSign}   label="Revenue"     value={`$${Number(stats?.totalRevenue ?? 0).toFixed(0)}`} color="#9333EA" delay={0.25} />
      </StatGrid>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <SearchBox value={search} onChange={setSearch} placeholder="Search customer, issue, city…" className="lg:w-80" />
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all" as const, label: "All", count: requests.length },
            ...(Object.keys(STATUS_META) as RepairStatus[]).map((s) => ({ value: s, label: STATUS_META[s].label, count: counts[s] })),
          ]}
        />
      </div>

      <Panel padded={false} className="overflow-hidden">
        {loading ? (
          <LoadingRows />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={requests.length === 0 ? "No repair requests yet" : "Nothing matches these filters"}
            body={requests.length === 0
              ? "When a customer books a technician from the chatbot, the job appears here for you to assign and track."
              : "Try a different status or clear the search."}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: "var(--color-bg)", borderBottom: "1px solid var(--color-border)" }}>
                    {["Customer", "Issue", "Status", "Technician", "Created", "Cost", ""].map((h) => (
                      <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => {
                    const meta = STATUS_META[r.status];
                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelected(r)}
                        className="cursor-pointer transition-colors hover:bg-[var(--color-bg)]"
                        style={{ borderBottom: "1px solid var(--color-border)" }}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar name={r.customer_name} size={34} />
                            <div className="min-w-0">
                              <p className="font-semibold truncate" style={{ color: "var(--color-text)" }}>{r.customer_name}</p>
                              <p className="text-xs truncate flex items-center gap-1" style={{ color: "var(--color-muted)" }}>
                                <MapPin size={10} /> {r.customer_city || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 max-w-[240px]">
                          <p className="line-clamp-2 text-[13px]" style={{ color: "var(--color-sub)" }}>{r.issue_description}</p>
                        </td>
                        <td className="px-5 py-3.5"><StatusPill label={meta.label} color={meta.color} bg={meta.bg} icon={meta.Icon} /></td>
                        <td className="px-5 py-3.5">
                          {r.agent ? (
                            <div className="flex items-center gap-2">
                              <Avatar name={r.agent.name} src={r.agent.photo_url} size={26} />
                              <span className="text-xs font-medium" style={{ color: "var(--color-sub)" }}>{r.agent.name}</span>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold" style={{ color: "#D97706" }}>Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs whitespace-nowrap" style={{ color: "var(--color-muted)" }}>
                          {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </td>
                        <td className="px-5 py-3.5 font-semibold whitespace-nowrap" style={{ color: r.repair_cost ? "#059669" : "var(--color-muted)" }}>
                          {r.repair_cost ? `$${Number(r.repair_cost).toFixed(2)}` : "—"}
                        </td>
                        <td className="px-5 py-3.5"><ChevronRight size={15} style={{ color: "var(--color-border-strong)" }} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden">
              {filtered.map((r) => {
                const meta = STATUS_META[r.status];
                return (
                  <li key={r.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                    <button type="button" onClick={() => setSelected(r)} className="w-full text-left p-4 flex gap-3">
                      <Avatar name={r.customer_name} size={38} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm truncate" style={{ color: "var(--color-text)" }}>{r.customer_name}</p>
                          <StatusPill label={meta.label} color={meta.color} bg={meta.bg} />
                        </div>
                        <p className="text-xs mt-1 line-clamp-2" style={{ color: "var(--color-sub)" }}>{r.issue_description}</p>
                        <p className="text-[11px] mt-1.5" style={{ color: "var(--color-muted)" }}>
                          {[r.customer_city, r.agent?.name ?? "Unassigned", new Date(r.created_at).toLocaleDateString()].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      {/* Detail Drawer */}
      <AnimatePresence>
        {selected && (
          <Drawer
            open
            onClose={() => setSelected(null)}
            icon={Wrench}
            color={STATUS_META[selected.status].color}
            title={`Repair #${selected.id.slice(0, 8).toUpperCase()}`}
            subtitle={`Opened ${new Date(selected.created_at).toLocaleString()}`}
          >
            {/* Progress stepper */}
            {selected.status === "cancelled" ? (
              <div className="rounded-2xl p-4 flex items-center gap-3" style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA" }}>
                <XCircle size={18} color="#DC2626" />
                <p className="text-sm font-semibold" style={{ color: "#B91C1C" }}>This job was cancelled</p>
              </div>
            ) : (
              <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
                <div className="flex items-center">
                  {STATUS_FLOW.map((s, i) => {
                    const meta = STATUS_META[s];
                    const idx = STATUS_FLOW.indexOf(selected.status);
                    const done = i <= idx;
                    return (
                      <div key={s} className="flex items-center flex-1 last:flex-none">
                        <div className="flex flex-col items-center gap-1.5">
                          <span
                            className="w-8 h-8 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: done ? meta.color : "var(--color-surface)", color: done ? "#FFFFFF" : "var(--color-muted)" }}
                          >
                            <meta.Icon size={14} />
                          </span>
                          <span className="text-[10px] font-semibold whitespace-nowrap" style={{ color: done ? "var(--color-text)" : "var(--color-muted)" }}>
                            {meta.label}
                          </span>
                        </div>
                        {i < STATUS_FLOW.length - 1 && (
                          <span className="flex-1 h-0.5 mx-1 mb-5 rounded-full" style={{ backgroundColor: i < idx ? STATUS_META[STATUS_FLOW[i + 1]].color : "var(--color-border)" }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Customer</FieldLabel>
              <div className="flex items-center gap-3 mb-3">
                <Avatar name={selected.customer_name} size={40} />
                <div className="min-w-0">
                  <p className="font-semibold text-sm" style={{ color: "var(--color-text)" }}>{selected.customer_name}</p>
                  <p className="text-xs truncate" style={{ color: "var(--color-muted)" }}>{selected.customer_email || "No email"}</p>
                </div>
              </div>
              <div className="space-y-2">
                {[
                  { icon: Phone, val: selected.customer_phone || "—", href: selected.customer_phone ? `tel:${selected.customer_phone}` : undefined },
                  { icon: MapPin, val: `${selected.customer_address ?? ""} ${selected.customer_city ?? ""}`.trim() || "—", href: undefined },
                  { icon: Calendar, val: selected.scheduled_date ? `Scheduled ${new Date(selected.scheduled_date).toLocaleDateString()}` : "Not scheduled yet", href: undefined },
                ].map(({ icon: Icon, val, href }) => (
                  <div key={val} className="flex items-center gap-2.5 text-sm">
                    <Icon size={14} style={{ color: "var(--color-muted)" }} />
                    {href ? <a href={href} style={{ color: "var(--color-primary)" }}>{val}</a> : <span style={{ color: "var(--color-sub)" }}>{val}</span>}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Reported issue</FieldLabel>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-text)" }}>{selected.issue_description}</p>
            </div>

            <TechnicianBrief repairRequestId={selected.id} />

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Technician</FieldLabel>
              {selected.agent ? (
                <div className="flex items-center gap-3">
                  <Avatar name={selected.agent.name} src={selected.agent.photo_url} size={40} />
                  <div>
                    <p className="font-semibold text-sm" style={{ color: "var(--color-text)" }}>{selected.agent.name}</p>
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--color-muted)" }}>
                      <Star size={11} fill="#F59E0B" color="#F59E0B" />
                      {Number(selected.agent.rating).toFixed(1)} · {selected.agent.phone}
                    </div>
                  </div>
                </div>
              ) : agents.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                  No technicians yet — add one under Field Agents first.
                </p>
              ) : (
                <>
                  <p className="text-xs mb-3" style={{ color: "var(--color-muted)" }}>Pick a technician to dispatch:</p>
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {agents.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => assignAgent(selected.id, a.id)}
                        disabled={updating}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-[var(--color-primary-light)] disabled:opacity-60"
                        style={{ border: "1px solid var(--color-border)" }}
                      >
                        <Avatar name={a.name} src={a.photo_url} size={32} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{a.name}</p>
                          <p className="text-xs truncate" style={{ color: "var(--color-muted)" }}>{a.service_areas?.join(", ") || "All areas"}</p>
                        </div>
                        <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: "var(--color-muted)" }}>
                          <Star size={11} fill="#F59E0B" color="#F59E0B" />{Number(a.rating).toFixed(1)}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {selected.status !== "completed" && selected.status !== "cancelled" && (
              <div>
                <FieldLabel>Move job to</FieldLabel>
                <div className="grid grid-cols-3 gap-2">
                  {(["in_progress", "completed", "cancelled"] as RepairStatus[]).map((s) => {
                    const m = STATUS_META[s];
                    return (
                      <button
                        key={s}
                        onClick={() => updateStatus(selected.id, s)}
                        disabled={updating || selected.status === s}
                        className="flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl text-xs font-semibold transition-opacity disabled:opacity-50"
                        style={{ background: m.bg, color: m.color, border: `1px solid ${m.color}30` }}
                      >
                        <m.Icon size={16} />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selected.status === "completed" && (
              <RepairCostForm
                current={selected.repair_cost}
                onSave={(cost) => updateStatus(selected.id, "completed", cost)}
                saving={updating}
              />
            )}
          </Drawer>
        )}
      </AnimatePresence>
    </div>
  );
}

function RepairCostForm({ current, onSave, saving }: { current: number | null; onSave: (c: number) => void; saving: boolean }) {
  const [cost, setCost] = useState(current?.toString() ?? "");
  return (
    <div className="rounded-2xl p-4" style={{ background: "#ecfdf5", border: "1px solid rgba(5,150,105,0.2)" }}>
      <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: "#059669" }}>Log Repair Cost</p>
      <div className="flex gap-2">
        <div className="flex items-center gap-2 flex-1 px-3 py-2 rounded-xl"
          style={{ background: "#fff", border: "1px solid var(--color-border)" }}>
          <DollarSign size={14} style={{ color: "var(--color-muted)" }} />
          <input type="number" value={cost} onChange={e => setCost(e.target.value)}
            placeholder="0.00" className="flex-1 text-sm outline-none bg-transparent"
            style={{ color: "var(--color-text)" }} />
        </div>
        <button onClick={() => onSave(parseFloat(cost) || 0)} disabled={saving || !cost}
          className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
          style={{ background: "#059669", opacity: saving || !cost ? 0.6 : 1 }}>
          Save
        </button>
      </div>
    </div>
  );
}
