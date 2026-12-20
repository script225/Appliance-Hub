"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Plus, ArrowUpRight, X, SlidersHorizontal, Trash2, Package } from "lucide-react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/hooks";
import { ApplianceImage } from "@/components/dashboard/appliance-image";
import { PageHeader, primaryButton, primaryButtonStyle } from "@/components/dashboard/page-header";

const CATEGORIES = ["All", "Refrigerator", "Washing Machine", "Television", "Oven", "Microwave", "Dishwasher", "Air Conditioner", "Water Heater"];
const STATUSES   = ["all", "active", "training", "draft"] as const;


export default function AppliancesPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const businessId = user?.business_id;

  const [search, setSearch]     = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus]     = useState<typeof STATUSES[number]>("all");
  const [showAdd, setShowAdd]   = useState(false);
  const [newName, setNewName]   = useState("");
  const [newModel, setNewModel] = useState("");
  const [newSku, setNewSku]     = useState("");
  const [newCategory, setNewCategory] = useState("Refrigerator");
  const [appliances, setAppliances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const MOCK_KEY = "scana_mock_appliances";

  const getMockAppliances = () => {
    try { return JSON.parse(localStorage.getItem(MOCK_KEY) || "[]"); } catch { return []; }
  };
  const saveMockAppliances = (list: any[]) => {
    localStorage.setItem(MOCK_KEY, JSON.stringify(list));
  };

  // Fetch appliances when businessId changes
  const fetchAppliances = async (bid: string, skipCache = false) => {
    if (!bid) { setLoading(false); return; }

    try {
      setLoading(true);
      setError(null);
      const response = await api.appliances.getByBusiness(bid, 100, 0, skipCache);
      if (response.data) {
        setAppliances(Array.isArray(response.data) ? response.data : []);
      } else {
        setAppliances([]);
      }
    } catch (err) {
      const isNetworkError = err instanceof TypeError && ((err as TypeError).message.includes("fetch") || (err as TypeError).message.includes("network"));
      if (isNetworkError) {
        // Load from local mock store when backend is unavailable
        setAppliances(getMockAppliances().filter((a: any) => a.business_id === bid));
        setError(null);
      } else {
        setError(err instanceof Error ? err.message : "Failed to fetch appliances");
        setAppliances([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    if (businessId) {
      fetchAppliances(businessId);
    }
  }, [businessId, isAuthenticated]);

  const filtered = appliances.filter((a) => {
    const matchSearch   = a.name?.toLowerCase().includes(search.toLowerCase()) || (a.model || "").toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === "All" || a.category === category;
    const matchStatus   = status === "all" || a.status === status;
    return matchSearch && matchCategory && matchStatus;
  });

  const handleCreateAppliance = async () => {
    if (!newName || !newModel || !newSku) {
      alert("Please fill in all fields");
      return;
    }

    try {
      setCreating(true);
      const result = await api.appliances.create({
        name: newName,
        model: newModel,
        sku: newSku,
        category: newCategory,
        business_id: businessId,
        color: "#6366F1",
      });

      // Handle both response formats: direct appliance object or wrapped in data property
      const createdData = (result as any).data || result;
      const applianceId = createdData?.id;
      
      if (!applianceId) {
        alert("Appliance created but ID was not returned. Please refresh and try again.");
        setCreating(false);
        return;
      }

      // Reset form and redirect
      setNewName("");
      setNewModel("");
      setNewSku("");
      setNewCategory("Refrigerator");
      setShowAdd(false);
      setCreating(false);
      
      // Redirect to the appliance detail page
      router.push(`/dashboard/appliances/${applianceId}`);
    } catch (error) {
      const isNetworkError = error instanceof TypeError && ((error as TypeError).message.includes("fetch") || (error as TypeError).message.includes("network"));

      if (isNetworkError) {
        // Mock fallback: save to localStorage and navigate to detail page
        const mockId = `mock-${Date.now()}`;
        const mockAppliance = {
          id: mockId,
          name: newName,
          model: newModel,
          sku: newSku,
          category: newCategory,
          business_id: businessId,
          color: "#6366F1",
          status: "active",
          scans: 0,
          claims_count: 0,
          documents: [],
          created_at: new Date().toISOString(),
        };
        const existing = getMockAppliances();
        existing.push(mockAppliance);
        saveMockAppliances(existing);
        
        // Reset form
        setNewName("");
        setNewModel("");
        setNewSku("");
        setNewCategory("Refrigerator");
        setShowAdd(false);
        setCreating(false);
        
        router.push(`/dashboard/appliances/${mockId}`);
        return;
      }

      alert("Failed to create appliance: " + (error instanceof Error ? error.message : "Unknown error"));
      setCreating(false);
    }
  };

  const handleDeleteAppliance = async (applianceId: string, applianceName: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!confirm(`Are you sure you want to delete "${applianceName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeleting(applianceId);
      await api.appliances.delete(applianceId);
      await new Promise(resolve => setTimeout(resolve, 500));
      if (businessId) await fetchAppliances(businessId, true);
      alert("Appliance deleted successfully");
    } catch (error) {
      const isNetworkError = error instanceof TypeError && ((error as TypeError).message.includes("fetch") || (error as TypeError).message.includes("network"));

      if (isNetworkError) {
        // Remove from localStorage mock store
        const updated = getMockAppliances().filter((a: any) => a.id !== applianceId);
        saveMockAppliances(updated);
        setAppliances(updated.filter((a: any) => a.business_id === businessId));
        alert("Appliance deleted successfully");
      } else {
        alert("Failed to delete appliance: " + (error instanceof Error ? error.message : "Unknown error"));
        if (businessId) await fetchAppliances(businessId, true);
      }
    } finally {
      setDeleting(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 text-center">
        <p style={{ color: "var(--color-muted)" }}>Please log in first</p>
      </div>
    );
  }

  if (!businessId) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 text-center">
        <p style={{ color: "var(--color-muted)" }}>Loading business info...</p>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8" style={{ fontFamily: "var(--font-sans)" }}>

      <PageHeader
        icon={Package}
        title="My Appliances"
        subtitle="Every product you support — each with its own QR code and AI assistant."
        stats={[
          { label: "Products", value: appliances.length },
          { label: "Live", value: appliances.filter((a) => a.status === "active").length },
          { label: "Training", value: appliances.filter((a) => a.status === "training").length },
          { label: "QR scans", value: appliances.reduce((n, a) => n + (a.scans_count || 0), 0) },
        ]}
        actions={
          <button onClick={() => setShowAdd(true)} className={primaryButton} style={primaryButtonStyle}>
            <Plus size={15} /> Add appliance
          </button>
        }
      />

      {/* Filters bar */}
      <div className="flex flex-wrap gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-56">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--color-muted)" }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or model…"
            className="w-full pl-9 pr-4 py-2 rounded-xl text-sm outline-none"
            style={{
              backgroundColor: "var(--color-card)",
              border: "1px solid var(--color-border)",
              color: "var(--color-text)",
              fontFamily: "var(--font-sans)",
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
            onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")}
          />
        </div>

        {/* Category pills */}
        <div className="flex gap-1.5 items-center overflow-x-auto max-w-full pb-1">
          <SlidersHorizontal size={13} style={{ color: "var(--color-muted)" }} />
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className="px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap shrink-0"
              style={{
                backgroundColor: category === c ? "var(--color-primary)" : "var(--color-card)",
                color: category === c ? "#fff" : "var(--color-sub)",
                border: `1px solid ${category === c ? "var(--color-primary)" : "var(--color-border)"}`,
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Status */}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof STATUSES[number])}
          className="px-3 py-2 rounded-xl text-xs font-medium outline-none"
          style={{
            backgroundColor: "var(--color-card)",
            border: "1px solid var(--color-border)",
            color: "var(--color-sub)",
            fontFamily: "var(--font-sans)",
          }}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="training">Training</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {/* Results count */}
      <p className="text-xs mb-4" style={{ color: "var(--color-muted)" }}>
        {filtered.length} result{filtered.length !== 1 ? "s" : ""}
        {search && ` for "${search}"`}
      </p>

      {/* Grid */}
      <AnimatePresence>
        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <p style={{ color: "var(--color-muted)" }}>Loading appliances...</p>
          </motion.div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <p style={{ color: "#EF4444" }}>Error: {error}</p>
            <button
              onClick={() => fetchAppliances(businessId)}
              className="mt-3 px-4 py-2 rounded-lg text-sm"
              style={{ backgroundColor: "var(--color-primary)", color: "#fff" }}
            >
              Retry
            </button>
          </motion.div>
        ) : appliances.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <p className="text-2xl mb-2">📦</p>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>No appliances yet</p>
            <p className="text-xs mt-1 mb-4" style={{ color: "var(--color-muted)" }}>Create your first appliance to get started</p>
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--color-primary)" }}
            >
              <Plus size={14} /> Add appliance
            </button>
          </motion.div>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <p className="text-2xl mb-2">🔍</p>
            <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>No appliances found</p>
            <p className="text-xs mt-1" style={{ color: "var(--color-muted)" }}>Try adjusting your search or filters</p>
          </motion.div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((a, i) => {
              const claimsCount = a.claims_count || 0;
              const color = a.color || "#6366F1";
              const documents = Array.isArray(a.documents) ? a.documents : [];
              const docCount = a.document_count ?? a.documents_count ?? documents.length;

              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.35 }}
                  whileHover={{ y: -3 }}
                  onClick={() => router.push(`/dashboard/appliances/${a.id}`)}
                  className="group cursor-pointer rounded-2xl overflow-hidden transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
                  style={{
                    backgroundColor: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  {/* Product photo */}
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <ApplianceImage
                      appliance={a}
                      className="w-full h-full transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full"
                      style={{
                        backgroundColor: a.status === "active" ? "#D1FAE5" : a.status === "training" ? "#FEF3C7" : "#F1F5F9",
                        color: a.status === "active" ? "#047857" : a.status === "training" ? "#B45309" : "#475569",
                      }}>
                      {a.status === "active" ? "● Live" : a.status === "training" ? "⟳ Training" : "Draft"}
                    </span>
                    <span className="absolute bottom-3 left-3 text-[11px] font-medium text-white/90">{a.category}</span>
                    <span className="absolute bottom-0 left-0 right-0 h-1" style={{ backgroundColor: color }} />
                  </div>

                  <div className="p-5">
                    {/* Info */}
                    <p className="text-sm font-semibold mb-0.5 leading-tight" style={{ color: "var(--color-text)", letterSpacing: "-0.01em" }}>
                      {a.name}
                    </p>
                    <p className="text-xs mb-1" style={{ color: "var(--color-muted)" }}>
                      {a.model}
                    </p>
                    <p className="text-xs font-mono mb-4" style={{ color: "var(--color-muted)" }}>
                      {a.sku}
                    </p>

                    {/* Mini stats row */}
                    <div
                      className="grid grid-cols-3 gap-2 py-3 rounded-xl mb-4"
                      style={{ backgroundColor: "var(--color-surface)" }}
                    >
                      {[
                        { label: "Scans", val: a.scans_count || 0 },
                        { label: "Claims", val: claimsCount },
                        { label: "Docs", val: docCount },
                      ].map((s) => (
                        <div key={s.label} className="text-center">
                          <p className="font-bold text-sm leading-none" style={{ color: "var(--color-text)" }}>{s.val}</p>
                          <p className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>{s.label}</p>
                        </div>
                      ))}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between">
                      <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>
                        {a.created_at ? `Added ${new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : ""}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => handleDeleteAppliance(a.id, a.name, e)}
                          disabled={deleting === a.id}
                          className="p-1.5 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          style={{
                            backgroundColor: deleting === a.id ? "rgba(220, 38, 38, 0.2)" : "rgba(220, 38, 38, 0.1)",
                            color: "#DC2626",
                            cursor: deleting === a.id ? "not-allowed" : "pointer",
                            opacity: deleting === a.id ? 1 : undefined,
                          }}
                          title={deleting === a.id ? "Deleting..." : "Delete appliance"}
                        >
                          {deleting === a.id ? "⋯" : <Trash2 size={14} />}
                        </button>
                        <div
                          className="flex items-center gap-1 text-xs font-semibold group-hover:gap-1.5 transition-all"
                          style={{ color }}
                        >
                          View <ArrowUpRight size={12} />
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* Add appliance modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ backgroundColor: "rgba(15,23,42,0.45)", backdropFilter: "blur(4px)" }}
            onClick={() => setShowAdd(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.22 }}
              className="w-full max-w-md rounded-2xl p-7"
              style={{
                backgroundColor: "var(--color-card)",
                border: "1px solid var(--color-border)",
                boxShadow: "var(--shadow-lg)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-bold tracking-tight" style={{ fontSize: "1.05rem", color: "var(--color-text)", letterSpacing: "-0.025em" }}>
                    Add new appliance
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: "var(--color-sub)" }}>
                    Create a product and upload its PDFs.
                  </p>
                </div>
                <button onClick={() => setShowAdd(false)} style={{ color: "var(--color-muted)" }}>
                  <X size={16} />
                </button>
              </div>

              <div className="flex flex-col gap-3">
                {[
                  { label: "Product name",    val: newName,  set: setNewName,  ph: "e.g. RF28 Refrigerator"    },
                  { label: "Model number",    val: newModel, set: setNewModel, ph: "e.g. RF28R7351SR"          },
                  { label: "SKU / Code",      val: newSku,   set: setNewSku,   ph: "e.g. SAM-RF28-001"         },
                ].map((f) => (
                  <div key={f.label}>
                    <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-text)" }}>{f.label}</label>
                    <input
                      type="text"
                      value={f.val}
                      onChange={(e) => f.set(e.target.value)}
                      placeholder={f.ph}
                      className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                      style={{
                        backgroundColor: "var(--color-surface)",
                        border: "1px solid var(--color-border)",
                        color: "var(--color-text)",
                        fontFamily: "var(--font-sans)",
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary)")}
                      onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--color-border)")}
                    />
                  </div>
                ))}

                {/* Category selector */}
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-text)" }}>Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                    style={{
                      backgroundColor: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text)",
                      fontFamily: "var(--font-sans)",
                    }}
                  >
                    {CATEGORIES.filter((c) => c !== "All").map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                  style={{ backgroundColor: "var(--color-surface)", color: "var(--color-sub)", border: "1px solid var(--color-border)" }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateAppliance}
                  disabled={creating}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white"
                  style={{
                    backgroundColor: creating ? "#999" : "var(--color-primary)",
                    boxShadow: "var(--shadow-indigo)",
                    cursor: creating ? "not-allowed" : "pointer"
                  }}
                >
                  {creating ? "Creating..." : "Create & upload PDFs →"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
