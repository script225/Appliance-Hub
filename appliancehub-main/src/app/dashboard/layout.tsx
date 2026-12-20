"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Package, BarChart3, Settings, HelpCircle, LogOut, Wrench, Users, ShoppingCart, Menu, X, Plus, Sparkles, ClipboardCheck, ShieldAlert, FileClock, Cable, Megaphone } from "lucide-react";
import { MOCK_USER } from "@/lib/mock-data";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [
      { href: "/dashboard",             icon: LayoutDashboard, label: "Dashboard" },
      { href: "/dashboard/appliances",  icon: Package,         label: "My Appliances" },
      { href: "/dashboard/analytics",   icon: BarChart3,       label: "Analytics" },
      { href: "/dashboard/campaigns",   icon: Megaphone,       label: "Campaigns" },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/dashboard/cases",       icon: ClipboardCheck,  label: "Support Cases" },
      { href: "/dashboard/repair",      icon: Wrench,          label: "Repair Jobs" },
      { href: "/dashboard/agents",      icon: Users,           label: "Field Agents" },
      { href: "/dashboard/parts",       icon: ShoppingCart,    label: "Spare Parts" },
      { href: "/dashboard/records",     icon: FileClock,       label: "Product Records" },
      { href: "/dashboard/recalls",     icon: ShieldAlert,     label: "Recalls & Safety" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/dashboard/connect",     icon: Cable,           label: "Scana Connect" },
      { href: "/dashboard/settings",    icon: Settings,        label: "Settings" },
      { href: "/dashboard/support",     icon: HelpCircle,      label: "Support" },
    ],
  },
];
const NAV = NAV_GROUPS.flatMap((g) => g.items);

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(MOCK_USER);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("ah_user");
    if (!stored) {
      router.replace("/login");
    } else {
      setUser(JSON.parse(stored));
      setReady(true);
    }
  }, [router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sidebarOpen]);

  const logout = () => {
    localStorage.removeItem("ah_user");
    localStorage.removeItem("ah_access_token");
    localStorage.removeItem("ah_refresh_token");
    router.push("/login");
  };

  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center" style={{ backgroundColor: "var(--color-bg)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: "var(--color-primary)" }}
          >
            <span className="text-white text-sm font-bold">A</span>
          </div>
          <p className="text-xs" style={{ color: "var(--color-muted)", fontFamily: "var(--font-sans)" }}>Loading…</p>
        </div>
      </div>
    );
  }

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
  const current = NAV.find((n) => isActive(n.href));
  const initials = user.initials ||
    (user.name || "?").split(/\s+/).map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();

  const sidebar = (
    <>
      <div
        className="flex items-center gap-3 px-4 lg:px-5 h-14 shrink-0"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <img src="/scana-logo.svg" alt="Scana" className="w-9 h-9 rounded-md shrink-0" />
        <span className="scana-wordmark text-lg font-extrabold tracking-tight" style={{ letterSpacing: "-0.03em" }}>
          Scana
        </span>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="ml-auto lg:hidden p-2 rounded-lg"
          style={{ color: "var(--color-muted)" }}
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 flex flex-col gap-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--color-muted)" }}>
              {group.title}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map(({ href, icon: Icon, label }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className="relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-[var(--color-bg)]"
                    style={{
                      backgroundColor: active ? "var(--color-primary-light)" : undefined,
                      color: active ? "var(--color-primary-dark)" : "var(--color-sub)",
                    }}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                        style={{ background: "var(--scana-gradient)" }}
                      />
                    )}
                    <Icon
                      size={17}
                      strokeWidth={active ? 2.1 : 1.7}
                      style={{ color: active ? "var(--color-primary)" : "var(--color-muted)" }}
                    />
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-3 pb-3">
        <div
          className="relative overflow-hidden rounded-2xl px-4 py-3.5 text-white"
          style={{ background: "var(--scana-gradient)" }}
        >
          <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-white/15" />
          <p className="relative text-xs font-semibold flex items-center gap-1.5">
            <Sparkles size={12} /> {user.plan || "Free"} plan
          </p>
          <Link href="/pricing" className="relative inline-block mt-1.5 text-[11px] font-medium text-white/90 underline underline-offset-2">
            Compare plans
          </Link>
        </div>
      </div>

      <div
        className="px-3 py-3 flex items-center gap-3"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
          style={{ background: "var(--scana-gradient)" }}
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold truncate" style={{ color: "var(--color-text)" }}>{user.name}</p>
          <p className="text-[11px] truncate" style={{ color: "var(--color-muted)" }}>{user.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="p-2 rounded-lg transition-colors shrink-0"
          style={{ color: "var(--color-muted)" }}
          title="Log out"
        >
          <LogOut size={14} />
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh flex" style={{ backgroundColor: "var(--color-bg)", fontFamily: "var(--font-sans)" }}>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-64 lg:w-60 shrink-0 flex flex-col fixed top-0 left-0 h-dvh z-50 transition-transform duration-300 ease-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          backgroundColor: "var(--color-card)",
          borderRight: "1px solid var(--color-border)",
        }}
      >
        {sidebar}
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-60">
        {/* Mobile top bar */}
        <header
          className="lg:hidden sticky top-0 z-30 flex items-center gap-3 px-4 h-14 shrink-0 safe-area-top"
          style={{
            backgroundColor: "var(--color-card)",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-1 rounded-lg"
            style={{ color: "var(--color-text)" }}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <img src="/scana-logo.svg" alt="" className="w-7 h-7 rounded-md" />
          <span className="scana-wordmark text-base font-extrabold">
            Scana
          </span>
          <span className="text-sm truncate" style={{ color: "var(--color-muted)" }}>/ {current?.label ?? "Dashboard"}</span>
        </header>

        {/* Desktop top bar */}
        <header
          className="hidden lg:flex sticky top-0 z-30 items-center gap-4 px-8 h-14 shrink-0 backdrop-blur"
          style={{ backgroundColor: "rgba(255,255,255,0.8)", borderBottom: "1px solid var(--color-border)" }}
        >
          <p className="text-sm" style={{ color: "var(--color-muted)" }}>
            Scana <span className="mx-1.5">/</span>
            <span className="font-semibold" style={{ color: "var(--color-text)" }}>{current?.label ?? "Dashboard"}</span>
          </p>
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/dashboard/appliances"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
              style={{ background: "var(--scana-gradient)" }}
            >
              <Plus size={13} /> New appliance
            </Link>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
              style={{ background: "var(--scana-gradient)" }}
              title={user.name}
            >
              {initials}
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 min-h-0" style={{ backgroundColor: "var(--color-bg)" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
