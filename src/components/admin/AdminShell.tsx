"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FilePlus2,
  Files,
  FolderKanban,
  ShieldCheck,
  Award,
  Ban,
  Settings,
  KeyRound,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";
import type { AdminProfile } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/generate", label: "Generate Certificate", icon: FilePlus2 },
  { href: "/admin/bulk", label: "Bulk Certificate Generation", icon: Files },
  { href: "/admin/certificates", label: "All Certificates", icon: FolderKanban },
  { href: "/admin/verify", label: "Certificate Verification", icon: ShieldCheck },
  { href: "/admin/ranks", label: "Achievement Ranks", icon: Award },
  { href: "/admin/revoked", label: "Revoked Certificates", icon: Ban },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/account", label: "Account & Security", icon: KeyRound },
];

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Logout failed");
      setLoggingOut(false);
    }
  };

  const renderNav = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-[#062957] text-white">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/rivexta-logo.png"
              alt="Rivexta"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <div className="text-xs font-extrabold tracking-wider uppercase">
              Rivexta LLP
            </div>
            <div className="text-[10px] font-medium text-[#E8CB6D]">
              Certificate Admin
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-white/70 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition ${
                isActive
                  ? "bg-[#1E78E0] text-white shadow-sm"
                  : "text-sky-100/80 hover:bg-white/8 hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? "text-white" : "text-sky-300/80"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <div className="my-3 border-t border-white/10" />

        <Link
          href="/verify"
          target="_blank"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-medium text-sky-200/80 transition hover:bg-white/8 hover:text-white"
        >
          <span className="flex items-center gap-3">
            <ExternalLink className="h-4 w-4 shrink-0 text-[#E8CB6D]" />
            Public Verify Site
          </span>
        </Link>
      </nav>

      {/* Admin Footer & Logout */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="mb-2 rounded-xl bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-bold text-white">
            {admin.full_name}
          </p>
          <p className="truncate text-[11px] text-sky-200/75">{admin.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-rose-200 transition hover:bg-rose-500/20 hover:text-white disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6FA]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        {renderNav()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#062957]/60 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-64 shadow-2xl">
            {renderNav(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden text-xs font-semibold tracking-wider text-slate-500 uppercase sm:block">
              Rivexta Technologies LLP · Certificate Management
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/generate"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E78E0] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1B65C0]"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New Certificate
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200/80 px-4 py-4 text-center text-[11px] font-medium text-slate-500 sm:px-6">
          Pune, Maharashtra · Developed by{" "}
          <span className="font-semibold text-[#062957]">
            Rivexta Technologies LLP
          </span>
        </footer>
      </div>
    </div>
  );
}
