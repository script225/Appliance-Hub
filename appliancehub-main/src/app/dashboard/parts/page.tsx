"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart, Plus, Package, DollarSign, Search, Edit3,
  Trash2, X, CheckCircle2, Clock, Truck, Box, ChevronRight, AlertTriangle,
} from "lucide-react";
import { PageHeader, primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";
import {
  Panel, StatTile, StatGrid, SearchBox, FilterChips, TabBar, StatusPill, Avatar,
  EmptyState, LoadingRows, Drawer, FieldLabel, cardStyle,
} from "@/components/dashboard/ui";
import { CompatibilityChecker } from "@/components/dashboard/insight-panels";
import { apiClient } from "@/lib/api-client";

interface SparePart {
  id: string;
  name: string;
  part_number?: string;
  description?: string;
  compatible_models?: string;
  price: number;
  stock_quantity: number;
  is_available: boolean;
  image_url?: string;
  category?: string;
  lead_time_days?: number;
  appliance_id?: string;
}

interface PartsOrder {
  id: string;
  customer_name: string;
  customer_email: string;
  total_amount: number;
  status: string;
  items: any[];
  created_at: string;
  tracking_number?: string;
}

const ORDER_STATUS_META: Record<string, { label: string; color: string; bg: string; Icon: any }> = {
  pending:   { label: "Pending",   color: "#D97706", bg: "rgba(217,119,6,0.09)",  Icon: Clock },
  confirmed: { label: "Confirmed", color: "#4F46E5", bg: "rgba(79,70,229,0.09)",  Icon: CheckCircle2 },
  shipped:   { label: "Shipped",   color: "#0891B2", bg: "rgba(8,145,178,0.09)",  Icon: Truck },
  delivered: { label: "Delivered", color: "#059669", bg: "rgba(5,150,105,0.09)",  Icon: CheckCircle2 },
  cancelled: { label: "Cancelled", color: "#DC2626", bg: "rgba(220,38,38,0.09)",  Icon: X },
};

const ORDER_FLOW = ["pending", "confirmed", "shipped", "delivered"];
const LOW_STOCK = 5;

const inputClass = "w-full px-3 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-200";
const inputStyle = { background: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" } as const;

export default function SparePartsPage() {
  const [parts, setParts] = useState<SparePart[]>([]);
  const [orders, setOrders] = useState<PartsOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"catalog" | "orders">("catalog");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SparePart | null>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<PartsOrder | null>(null);
  const [updatingOrder, setUpdatingOrder] = useState(false);
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out" | "unavailable">("all");
  const [orderFilter, setOrderFilter] = useState<string>("all");

  const user = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("ah_user") ?? "{}") : {};
  const bid = user.business_id;

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const [p, o] = await Promise.all([
        (apiClient as any).getSparePartsByBusiness(bid),
        (apiClient as any).getPartsOrdersByBusiness(bid),
      ]);
      setParts(p ?? []);
      setOrders(o ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const stockOf = (p: SparePart) => Number(p.stock_quantity) || 0;
  const lowStock = parts.filter((p) => stockOf(p) > 0 && stockOf(p) < LOW_STOCK).length;
  const outOfStock = parts.filter((p) => stockOf(p) === 0).length;
  const orderCounts = orders.reduce<Record<string, number>>((acc, o) => ({ ...acc, [o.status]: (acc[o.status] ?? 0) + 1 }), {});
  const visibleOrders = orderFilter === "all" ? orders : orders.filter((o) => o.status === orderFilter);

  const filteredParts = parts.filter(p => {
    if (stockFilter === "low" && !(stockOf(p) > 0 && stockOf(p) < LOW_STOCK)) return false;
    if (stockFilter === "out" && stockOf(p) !== 0) return false;
    if (stockFilter === "unavailable" && p.is_available) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.part_number?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
  });

  const openNewPart = () => {
    setForm({ business_id: bid, is_available: true, price: 0, stock_quantity: 0 });
    setEditing(null);
    setShowForm(true);
  };
  const openEditPart = (p: SparePart) => { setForm({ ...p }); setEditing(p); setShowForm(true); };

  const savePart = async () => {
    setSaving(true);
    try {
      if (editing) {
        const res = await (apiClient as any).updateSparePart(editing.id, form);
        setParts(prev => prev.map(p => p.id === editing.id ? res : p));
      } else {
        const res = await (apiClient as any).createSparePart({ ...form, business_id: bid });
        setParts(prev => [res, ...prev]);
      }
      setShowForm(false);
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const deletePart = async (id: string) => {
    if (!confirm("Remove this part?")) return;
    try {
      await (apiClient as any).deleteSparePart(id);
      setParts(prev => prev.filter(p => p.id !== id));
    } catch (e) { console.error(e); }
  };

  const updateOrderStatus = async (orderId: string, status: string, tracking?: string) => {
    setUpdatingOrder(true);
    try {
      const res = await (apiClient as any).updatePartsOrderStatus(orderId, { status, tracking_number: tracking });
      setOrders(prev => prev.map(o => o.id === orderId ? res : o));
      setSelectedOrder(res);
    } catch (e) { console.error(e); }
    finally { setUpdatingOrder(false); }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>

      <PageHeader
        icon={ShoppingCart}
        title="Spare Parts"
        subtitle="Your parts catalog and every customer order, from payment to delivery."
        color="#9333EA"
        actions={tab === "catalog" ? (
          <button onClick={openNewPart} className={primaryButton} style={primaryButtonStyle}>
            <Plus size={15} /> Add part
          </button>
        ) : undefined}
      />

      <StatGrid cols={4}>
        <StatTile icon={Package}      label="Parts"      value={parts.length} color="#9333EA" hint={`${parts.filter((p) => p.is_available).length} available`} delay={0.05} />
        <StatTile icon={AlertTriangle} label="Low stock" value={lowStock} color="#D97706" hint={`${outOfStock} out of stock`} delay={0.1} />
        <StatTile icon={ShoppingCart} label="Orders"     value={orders.length} color="#0891B2" hint={`${orderCounts.pending ?? 0} pending`} delay={0.15} />
        <StatTile icon={DollarSign}   label="Revenue"    value={`$${orders.reduce((s, o) => s + Number(o.total_amount || 0), 0).toFixed(0)}`} color="#059669" delay={0.2} />
      </StatGrid>

      <TabBar
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "catalog", label: "Parts catalog", icon: Box, count: parts.length },
          { value: "orders", label: "Customer orders", icon: Truck, count: orders.length },
        ]}
      />

      {/* ── Catalog ── */}
      {tab === "catalog" && (
        <>
          <CompatibilityChecker />
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
            <SearchBox value={search} onChange={setSearch} placeholder="Search name, part number, category…" className="lg:w-80" />
            <FilterChips
              value={stockFilter}
              onChange={setStockFilter}
              options={[
                { value: "all", label: "All", count: parts.length },
                { value: "low", label: "Low stock", count: lowStock },
                { value: "out", label: "Out of stock", count: outOfStock },
                { value: "unavailable", label: "Hidden", count: parts.filter((p) => !p.is_available).length },
              ]}
            />
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-72 rounded-2xl animate-pulse" style={{ backgroundColor: "var(--color-surface)" }} />)}
            </div>
          ) : parts.length === 0 ? (
            <Panel>
              <EmptyState
                icon={Package}
                title="No parts yet"
                body="Add parts to your catalog so the chatbot can recommend them and customers can order directly."
                action={<button onClick={openNewPart} className={primaryButton} style={primaryButtonStyle}><Plus size={15} /> Add first part</button>}
              />
            </Panel>
          ) : filteredParts.length === 0 ? (
            <Panel><EmptyState icon={Search} title="No parts match" body="Try another filter or search term." /></Panel>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredParts.map((part, i) => {
                const stock = Number(part.stock_quantity) || 0;
                const stockTone = stock === 0 ? "#DC2626" : stock < LOW_STOCK ? "#D97706" : "#059669";
                return (
                  <motion.div
                    key={part.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 8) * 0.04 }}
                    whileHover={{ y: -3 }}
                    className="group rounded-2xl overflow-hidden flex flex-col"
                    style={cardStyle}
                  >
                    <div className="relative h-40 flex items-center justify-center overflow-hidden"
                      style={{ background: "linear-gradient(135deg, #F3E8FF, #EEF2FF)" }}>
                      {part.image_url
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={part.image_url} alt={part.name} className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105" />
                        : <Box size={40} strokeWidth={1.3} style={{ color: "#9333EA" }} />}
                      <div className="absolute top-3 left-3">
                        <StatusPill
                          label={part.is_available ? "Available" : "Hidden"}
                          color={part.is_available ? "#047857" : "#475569"}
                          bg={part.is_available ? "#D1FAE5" : "#F1F5F9"}
                        />
                      </div>
                      <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEditPart(part)} className="w-8 h-8 rounded-lg flex items-center justify-center bg-white shadow-sm" title="Edit">
                          <Edit3 size={13} style={{ color: "var(--color-sub)" }} />
                        </button>
                        <button onClick={() => deletePart(part.id)} className="w-8 h-8 rounded-lg flex items-center justify-center bg-white shadow-sm" title="Remove">
                          <Trash2 size={13} style={{ color: "#DC2626" }} />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                      {part.category && (
                        <p className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "#9333EA" }}>{part.category}</p>
                      )}
                      <p className="font-bold text-sm mt-0.5" style={{ color: "var(--color-text)" }}>{part.name}</p>
                      {part.part_number && (
                        <p className="text-[11px] font-mono mt-0.5" style={{ color: "var(--color-muted)" }}>#{part.part_number}</p>
                      )}
                      {part.compatible_models && (
                        <p className="text-[11px] mt-1.5 line-clamp-1" style={{ color: "var(--color-sub)" }}>Fits {part.compatible_models}</p>
                      )}

                      <div className="mt-auto pt-4 flex items-end justify-between">
                        <p className="text-xl font-bold" style={{ color: "var(--color-text)", letterSpacing: "-0.02em" }}>
                          ${Number(part.price).toFixed(2)}
                        </p>
                        <div className="text-right">
                          <p className="text-[11px] font-semibold" style={{ color: stockTone }}>
                            {stock === 0 ? "Out of stock" : `${stock} in stock`}
                          </p>
                          {part.lead_time_days ? (
                            <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>Ships in {part.lead_time_days}d</p>
                          ) : null}
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full mt-2 overflow-hidden" style={{ backgroundColor: "var(--color-surface)" }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.min(100, (stock / (LOW_STOCK * 4)) * 100)}%`, backgroundColor: stockTone }} />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── Orders ── */}
      {tab === "orders" && (
        <>
          <div className="mb-4">
            <FilterChips
              value={orderFilter}
              onChange={setOrderFilter}
              options={[
                { value: "all", label: "All", count: orders.length },
                ...Object.entries(ORDER_STATUS_META).map(([k, m]) => ({ value: k, label: m.label, count: orderCounts[k] ?? 0 })),
              ]}
            />
          </div>
          <Panel padded={false} className="overflow-hidden">
            {loading ? (
              <LoadingRows />
            ) : visibleOrders.length === 0 ? (
              <EmptyState
                icon={Truck}
                title={orders.length === 0 ? "No orders yet" : "No orders with this status"}
                body={orders.length === 0 ? "Orders placed through the chatbot show up here for you to confirm and ship." : undefined}
              />
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr style={{ backgroundColor: "var(--color-bg)", borderBottom: "1px solid var(--color-border)" }}>
                        {["Order", "Customer", "Items", "Total", "Status", "Placed", ""].map((h) => (
                          <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--color-muted)" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleOrders.map((o) => {
                        const meta = ORDER_STATUS_META[o.status] ?? ORDER_STATUS_META.pending;
                        return (
                          <tr key={o.id} onClick={() => setSelectedOrder(o)}
                            className="cursor-pointer transition-colors hover:bg-[var(--color-bg)]"
                            style={{ borderBottom: "1px solid var(--color-border)" }}>
                            <td className="px-5 py-3.5 font-mono text-xs font-semibold" style={{ color: "var(--color-primary)" }}>
                              #{o.id.slice(0, 8).toUpperCase()}
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <Avatar name={o.customer_name} size={30} />
                                <div className="min-w-0">
                                  <p className="font-medium truncate" style={{ color: "var(--color-text)" }}>{o.customer_name}</p>
                                  <p className="text-[11px] truncate" style={{ color: "var(--color-muted)" }}>{o.customer_email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-xs" style={{ color: "var(--color-sub)" }}>
                              {o.items?.length ?? 0} item{(o.items?.length ?? 0) === 1 ? "" : "s"}
                            </td>
                            <td className="px-5 py-3.5 font-bold" style={{ color: "var(--color-text)" }}>${Number(o.total_amount).toFixed(2)}</td>
                            <td className="px-5 py-3.5"><StatusPill label={meta.label} color={meta.color} bg={meta.bg} icon={meta.Icon} /></td>
                            <td className="px-5 py-3.5 text-xs whitespace-nowrap" style={{ color: "var(--color-muted)" }}>
                              {new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                            </td>
                            <td className="px-5 py-3.5"><ChevronRight size={15} style={{ color: "var(--color-border-strong)" }} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <ul className="md:hidden">
                  {visibleOrders.map((o) => {
                    const meta = ORDER_STATUS_META[o.status] ?? ORDER_STATUS_META.pending;
                    return (
                      <li key={o.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                        <button type="button" onClick={() => setSelectedOrder(o)} className="w-full text-left p-4 flex gap-3">
                          <Avatar name={o.customer_name} size={38} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-sm truncate" style={{ color: "var(--color-text)" }}>{o.customer_name}</p>
                              <p className="font-bold text-sm" style={{ color: "var(--color-text)" }}>${Number(o.total_amount).toFixed(2)}</p>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-1.5">
                              <StatusPill label={meta.label} color={meta.color} bg={meta.bg} />
                              <span className="text-[11px]" style={{ color: "var(--color-muted)" }}>
                                #{o.id.slice(0, 8).toUpperCase()} · {new Date(o.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </Panel>
        </>
      )}

      {/* Order Detail Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <Drawer
            open
            onClose={() => setSelectedOrder(null)}
            icon={ShoppingCart}
            color={(ORDER_STATUS_META[selectedOrder.status] ?? ORDER_STATUS_META.pending).color}
            title={`Order #${selectedOrder.id.slice(0, 8).toUpperCase()}`}
            subtitle={`Placed ${new Date(selectedOrder.created_at).toLocaleString()}`}
          >
            {selectedOrder.status === "cancelled" ? (
              <div className="rounded-2xl p-4 flex items-center gap-3" style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA" }}>
                <X size={18} color="#DC2626" />
                <p className="text-sm font-semibold" style={{ color: "#B91C1C" }}>This order was cancelled</p>
              </div>
            ) : (
              <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
                <FieldLabel>Fulfilment</FieldLabel>
                <div className="flex items-center">
                  {ORDER_FLOW.map((s, i) => {
                    const meta = ORDER_STATUS_META[s];
                    const idx = ORDER_FLOW.indexOf(selectedOrder.status);
                    const done = i <= idx;
                    return (
                      <div key={s} className="flex items-center flex-1 last:flex-none">
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(selectedOrder.id, s)}
                          disabled={updatingOrder || selectedOrder.status === s}
                          className="flex flex-col items-center gap-1.5 cursor-pointer disabled:cursor-default"
                          title={`Mark as ${meta.label}`}
                        >
                          <span className="w-8 h-8 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: done ? meta.color : "var(--color-surface)", color: done ? "#FFFFFF" : "var(--color-muted)" }}>
                            <meta.Icon size={14} />
                          </span>
                          <span className="text-[10px] font-semibold" style={{ color: done ? "var(--color-text)" : "var(--color-muted)" }}>{meta.label}</span>
                        </button>
                        {i < ORDER_FLOW.length - 1 && (
                          <span className="flex-1 h-0.5 mx-1 mb-5 rounded-full" style={{ backgroundColor: i < idx ? ORDER_STATUS_META[ORDER_FLOW[i + 1]].color : "var(--color-border)" }} />
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] mt-3" style={{ color: "var(--color-muted)" }}>Tap a step to move the order there.</p>
              </div>
            )}

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Customer</FieldLabel>
              <div className="flex items-center gap-3">
                <Avatar name={selectedOrder.customer_name} size={40} />
                <div className="min-w-0">
                  <p className="font-semibold text-sm" style={{ color: "var(--color-text)" }}>{selectedOrder.customer_name}</p>
                  <a href={`mailto:${selectedOrder.customer_email}`} className="text-xs truncate block" style={{ color: "var(--color-primary)" }}>
                    {selectedOrder.customer_email}
                  </a>
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Items</FieldLabel>
              <div className="space-y-2.5">
                {selectedOrder.items?.map((item: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: "#F3E8FF" }}>
                      <Box size={14} color="#9333EA" />
                    </span>
                    <span className="flex-1 min-w-0 truncate" style={{ color: "var(--color-text)" }}>
                      {item.name} <span style={{ color: "var(--color-muted)" }}>×{item.quantity}</span>
                    </span>
                    <span className="font-semibold" style={{ color: "var(--color-text)" }}>
                      ${(Number(item.unit_price) * Number(item.quantity)).toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="pt-3 flex justify-between font-bold" style={{ borderTop: "1px dashed var(--color-border)" }}>
                  <span style={{ color: "var(--color-text)" }}>Total</span>
                  <span style={{ color: "#059669" }}>${Number(selectedOrder.total_amount).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Tracking number</FieldLabel>
              <TrackingInput
                current={selectedOrder.tracking_number}
                onSave={(tn) => updateOrderStatus(selectedOrder.id, selectedOrder.status, tn)}
                saving={updatingOrder}
              />
            </div>

            {selectedOrder.status !== "cancelled" && selectedOrder.status !== "delivered" && (
              <button
                onClick={() => updateOrderStatus(selectedOrder.id, "cancelled")}
                disabled={updatingOrder}
                className="w-full py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60"
                style={{ color: "#DC2626", backgroundColor: "#FEF2F2", border: "1px solid #FECACA" }}
              >
                Cancel order
              </button>
            )}
          </Drawer>
        )}
      </AnimatePresence>

      {/* Part Form Drawer */}
      <AnimatePresence>
        {showForm && (
          <Drawer
            open
            onClose={() => setShowForm(false)}
            icon={editing ? Edit3 : Plus}
            color="#9333EA"
            title={editing ? `Edit ${editing.name}` : "Add a spare part"}
            subtitle="Parts the chatbot can recommend and customers can order"
          >
            <div className="rounded-2xl p-4 space-y-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Details</FieldLabel>
              {[
                { label: "Part name *", key: "name", placeholder: "Door gasket" },
                { label: "Part number", key: "part_number", placeholder: "DC97-16151A" },
                { label: "Category", key: "category", placeholder: "Seals & gaskets" },
                { label: "Compatible models", key: "compatible_models", placeholder: "WF45T6000AW, WF45R6100AW" },
                { label: "Image URL", key: "image_url", placeholder: "https://…" },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>{label}</label>
                  <input value={form[key] ?? ""} placeholder={placeholder}
                    onChange={(e) => setForm((f: any) => ({ ...f, [key]: e.target.value }))}
                    className={inputClass} style={inputStyle} />
                </div>
              ))}
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>Description</label>
                <textarea value={form.description ?? ""} onChange={(e) => setForm((f: any) => ({ ...f, description: e.target.value }))}
                  rows={2} className={`${inputClass} resize-none`} style={inputStyle} />
              </div>
            </div>

            <div className="rounded-2xl p-4" style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
              <FieldLabel>Pricing & stock</FieldLabel>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Price ($) *", key: "price" },
                  { label: "In stock", key: "stock_quantity" },
                  { label: "Ships in (days)", key: "lead_time_days" },
                ].map(({ label, key }) => (
                  <div key={key}>
                    <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--color-sub)" }}>{label}</label>
                    <input type="number" min={0} value={form[key] ?? ""}
                      onChange={(e) => setForm((f: any) => ({ ...f, [key]: e.target.value }))}
                      className={inputClass} style={inputStyle} />
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setForm((f: any) => ({ ...f, is_available: !f.is_available }))}
                className="mt-4 flex items-center gap-3 text-left cursor-pointer">
                <span className="w-10 h-6 rounded-full relative transition-colors shrink-0"
                  style={{ background: form.is_available ? "var(--color-primary)" : "var(--color-border-strong)" }}>
                  <span className="rounded-full bg-white absolute top-[3px] transition-all"
                    style={{ width: 18, height: 18, left: form.is_available ? 19 : 3, boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
                </span>
                <span>
                  <span className="block text-sm font-medium" style={{ color: "var(--color-text)" }}>Available to order</span>
                  <span className="block text-[11px]" style={{ color: "var(--color-muted)" }}>Turn off to hide it from customers</span>
                </span>
              </button>
            </div>

            <button onClick={savePart} disabled={saving || !form.name}
              className="w-full py-3 rounded-xl text-sm font-bold text-white transition-opacity disabled:opacity-60"
              style={{ background: "var(--scana-gradient)" }}>
              {saving ? "Saving…" : editing ? "Save changes" : "Add part"}
            </button>
          </Drawer>
        )}
      </AnimatePresence>
    </div>
  );
}

function TrackingInput({ current, onSave, saving }: { current?: string; onSave: (t: string) => void; saving: boolean }) {
  const [val, setVal] = useState(current ?? "");
  return (
    <div className="flex gap-2">
      <input value={val} onChange={e => setVal(e.target.value)}
        placeholder="Enter tracking number…"
        className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none"
        style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-text)" }} />
      <button onClick={() => onSave(val)} disabled={saving || !val}
        className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
        style={{ background: "var(--scana-gradient)", opacity: saving || !val ? 0.6 : 1 }}>
        Save
      </button>
    </div>
  );
}
