"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  QrCode,
  ScanLine,
  CheckCircle,
  Sparkles,
  Palette,
  FileSpreadsheet,
  Settings,
  Shield,
  Building,
  UserCheck,
  History,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Calendar,
  MapPin,
  CalendarRange,
  HandCoins,
  MessageSquareText,
} from "lucide-react";
import { EventProvider, useEvent } from "@/components/EventProvider";
import { DatixLogoMark } from "@/components/DatixLogo";

const navItems = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Events", href: "/admin/events", icon: CalendarRange },
  { label: "Guests", href: "/admin/guests", icon: Users },
  { label: "Add Guest", href: "/admin/guests/add", icon: UserPlus },
  { label: "Templates", href: "/admin/templates", icon: Palette },
  {
    label: "Template Designer",
    href: "/admin/template-designer",
    icon: Sparkles,
  },
  { label: "QR Codes", href: "/admin/qr-codes", icon: QrCode },
  { label: "Mobile Scanner", href: "/scanner", icon: ScanLine },
  { label: "Check-ins Log", href: "/admin/check-ins", icon: CheckCircle },
  { label: "Contributions", href: "/admin/contributions", icon: HandCoins },
  { label: "Message Log", href: "/admin/message-log", icon: MessageSquareText },
  { label: "Staff Members", href: "/admin/staff", icon: UserCheck },
  { label: "Entrance Gates", href: "/admin/entrances", icon: Building },
  {
    label: "Reports & Export",
    href: "/admin/reports",
    icon: FileSpreadsheet,
  },
  { label: "Event Settings", href: "/admin/settings", icon: Settings },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: History },
  { label: "Change Password", href: "/admin/change-password", icon: Shield },
  { label: "Two-Factor Auth", href: "/admin/two-factor", icon: ShieldCheck },
];

function AdminShell({
  children,
  user,
  onLogout,
}: {
  children: React.ReactNode;
  user: { name: string; username: string; role: string } | null;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentEvent, events, currentEventId, setCurrentEventId } = useEvent();

  return (
    <div className="min-h-screen bg-[#070B1A] text-orange-50 font-sans flex flex-col selection:bg-orange-500 selection:text-black">
      {/* Top Header Banner */}
      <header className="bg-[#111A33] border-b border-orange-500/20 px-4 py-3 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-zinc-900 border border-orange-500/30 text-orange-400"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>

            <Link href="/admin" className="flex items-center space-x-2">
              <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/40 flex items-center justify-center text-orange-400">
                <DatixLogoMark className="w-5 h-5" />
              </div>
              <div>
                <span className="font-serif font-bold text-orange-400 text-sm md:text-base tracking-wider block">
                  {currentEvent?.name || "EVENT MANAGEMENT"}
                </span>
                <span className="text-[10px] text-zinc-400 font-mono hidden sm:block">
                  DIGITAL INVITATION & QR MANAGEMENT SYSTEM
                </span>
              </div>
            </Link>
          </div>

          {/* Event Switcher + Quick Info Pill */}
          <div className="hidden md:flex items-center space-x-3 text-xs">
            {events.length > 1 && (
              <select
                value={currentEventId ?? ""}
                onChange={(e) => setCurrentEventId(Number(e.target.value))}
                className="bg-zinc-950/80 border border-orange-500/20 text-orange-300 px-3 py-1.5 rounded-full text-xs max-w-[180px] truncate focus:outline-none"
                title="Switch event"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name} ({ev.status})
                  </option>
                ))}
              </select>
            )}
            {currentEvent && (
              <div className="flex items-center space-x-4 bg-zinc-950/80 border border-orange-500/20 px-4 py-1.5 rounded-full">
                <span className="flex items-center space-x-1 text-orange-300 font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-orange-400" />
                  <span>{currentEvent.date}</span>
                </span>
                <span className="text-zinc-600">•</span>
                <span className="flex items-center space-x-1 text-zinc-300">
                  <MapPin className="w-3.5 h-3.5 text-orange-400" />
                  <span>{currentEvent.venue}</span>
                </span>
              </div>
            )}
          </div>

          {/* User Account / Logout */}
          <div className="flex items-center space-x-3">
            {user && (
              <div className="text-right hidden sm:block text-xs">
                <div className="font-bold text-white">{user.name}</div>
                <div className="text-[10px] text-orange-400 font-mono uppercase">
                  {user.role}
                </div>
              </div>
            )}
            <button
              onClick={onLogout}
              className="flex items-center space-x-1 bg-zinc-900 hover:bg-rose-950 text-rose-300 border border-rose-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 flex max-w-7xl mx-auto w-full">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 bg-[#111A33]/80 border-r border-orange-500/20 p-4 space-y-1 flex-shrink-0">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 px-3 py-2">
            ADMIN NAVIGATION
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? "bg-orange-500 text-black shadow-lg shadow-orange-500/10 font-bold"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-orange-400"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? "text-black" : "text-orange-400"}`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </aside>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-[57px] bg-black/90 backdrop-blur-md z-30 p-4 overflow-y-auto space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 px-3 py-2">
              ADMIN MENU
            </div>
            {events.length > 1 && (
              <select
                value={currentEventId ?? ""}
                onChange={(e) => setCurrentEventId(Number(e.target.value))}
                className="w-full mb-2 bg-zinc-950 border border-orange-500/30 text-orange-300 px-3 py-2.5 rounded-xl text-sm"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name} ({ev.status})
                  </option>
                ))}
              </select>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                    active
                      ? "bg-orange-500 text-black font-bold"
                      : "text-zinc-200 hover:bg-zinc-900 hover:text-orange-400"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${active ? "text-black" : "text-orange-400"}`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Content View */}
        <main className="flex-1 p-4 md:p-8 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{
    name: string;
    username: string;
    role: string;
  } | null>(null);

  useEffect(() => {
    // Avoid running authorization checks if the user is explicitly on the login screen
    if (pathname === "/admin/login") return;

    fetch("/api/auth/me")
      .then((res) => {
        if (!res.ok) {
          router.push("/admin/login");
        } else {
          return res.json();
        }
      })
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          if (data.user.mustChangePassword && pathname !== "/admin/change-password") {
            router.push("/admin/change-password?forced=1");
          }
        }
      })
      .catch(() => router.push("/admin/login"));
  }, [pathname, router]);

  // Skip layout structural shells safely *after* all hooks have finished registering
  if (pathname === "/admin/login" || pathname === "/admin/change-password") {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  return (
    <EventProvider>
      <AdminShell user={user} onLogout={handleLogout}>
        {children}
      </AdminShell>
    </EventProvider>
  );
}
