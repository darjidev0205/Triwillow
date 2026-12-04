"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Compass,
  BookOpen,
  FileCheck2,
  TrendingUp,
  Award,
  Bell,
  LifeBuoy,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  ClipboardList,
  Layers,
  ShieldCheck,
  Briefcase,
  MessageSquare,
  BarChart3,
  FileText,
  Megaphone,
  Lock,
  ScrollText,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import type { NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const NAV_ICON_MAP: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/intern/dashboard": LayoutDashboard,
  "/intern/projects": Compass,
  "/intern/my-projects": FolderKanban,
  "/intern/resources": BookOpen,
  "/intern/progress": TrendingUp,
  "/intern/certificates": Award,
  "/intern/offer-letter": FileText,
  "/intern/submissions": FileCheck2,
  "/intern/assessment": ClipboardList,
  "/intern/completion": Award,
  "/dashboard/programs": BookOpen,
  "/dashboard/explore": Compass,
  "/dashboard/projects": FolderKanban,
  "/dashboard/submissions": FileCheck2,
  "/dashboard/progress": TrendingUp,
  "/dashboard/certificates": Award,
  "/dashboard/notifications": Bell,
  "/dashboard/support": LifeBuoy,
  "/dashboard/profile": User,
  "/dashboard/settings": Settings,
  "/admin": LayoutDashboard,
  "/admin/campaigns": Megaphone,
  "/admin/payments": Briefcase,
  "/admin/interns": Users,
  "/admin/email-logs": ScrollText,
  "/admin/students": Users,
  "/admin/applications": ClipboardList,
  "/admin/recruitment": BarChart3,
  "/admin/recruitment/campaigns": Megaphone,
  "/admin/recruitment/applications": ClipboardList,
  "/admin/recruitment/imports": FileText,
  "/admin/settings/integrations": Settings,
  "/admin/system-health": ShieldCheck,
  "/admin/enrollments": BookOpen,
  "/admin/domains": Compass,
  "/admin/programs": Layers,
  "/admin/projects": FolderKanban,
  "/admin/submissions": FileCheck2,
  "/admin/reviews": ShieldCheck,
  "/admin/completions": Award,
  "/admin/assessments": ClipboardList,
  "/admin/completion-settings": Settings,
  "/admin/certificates": Award,
  "/admin/offer-letters": FileText,
  "/admin/clients": Briefcase,
  "/admin/enquiries": MessageSquare,
  "/admin/services": Layers,
  "/admin/portfolio": FolderKanban,
  "/admin/announcements": Megaphone,
  "/admin/support": LifeBuoy,
  "/admin/team": Users,
  "/admin/roles": Lock,
  "/admin/audit-logs": ScrollText,
  "/admin/analytics": BarChart3,
  "/admin/content": FileText,
  "/admin/settings": Settings,
};

interface PortalShellProps {
  portalLabel: string;
  navItems: NavItem[];
  userName: string;
  userSubtitle: string;
  unreadCount?: number;
  notificationsHref: string;
  children: React.ReactNode;
}

export function PortalShell({
  portalLabel,
  navItems,
  userName,
  userSubtitle,
  unreadCount = 0,
  notificationsHref,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out.");
    router.push(pathname.startsWith("/admin") ? "/admin/login" : "/intern/login");
    router.refresh();
  };

  const renderLinks = (isCollapsed: boolean) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label={portalLabel}>
      {navItems.map((item) => {
        const Icon = NAV_ICON_MAP[item.href] ?? LayoutDashboard;
        const active =
          item.href === "/dashboard" ||
          item.href === "/intern/dashboard" ||
          item.href === "/admin" ||
          item.href === "/admin/dashboard" ||
          item.href === "/admin/interns"
            ? pathname === item.href ||
              (item.href === "/admin/dashboard" && pathname === "/admin") ||
              (item.href === "/intern/dashboard" && pathname === "/dashboard")
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "clip-diagonal-cut-sm flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-all",
              active
                ? "bg-[#EA4335] text-white shadow-[0_6px_18px_rgba(234,67,53,0.35)]"
                : "text-white/70 hover:bg-white/10 hover:text-white",
              isCollapsed && "justify-center px-2"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
            {!isCollapsed && item.phaseBadge && (
              <span className="border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/50">
                {item.phaseBadge}
              </span>
            )}
            {!isCollapsed && item.badgeKey === "notifications" && unreadCount > 0 && (
              <span className="rounded-full bg-[#FBBC05] px-1.5 py-0.5 text-[10px] font-bold text-[#171717]">
                {unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#0B0E14] text-white">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden flex-col border-r border-white/10 bg-[#080B10] text-white transition-all duration-200 lg:flex",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="grid h-0.5 w-full grid-cols-4">
          <div className="bg-[#EA4335]" />
          <div className="bg-[#4285F4]" />
          <div className="bg-[#34A853]" />
          <div className="bg-[#FBBC05]" />
        </div>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed ? (
            <div className="min-w-0">
              <BrandLogo variant="dark" size="sm" href="/" />
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                {portalLabel}
              </p>
            </div>
          ) : (
            <BrandLogo variant="dark" showText={false} size="sm" href="/" />
          )}
          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {renderLinks(collapsed)}

        <div className="border-t border-white/10 p-3">
          {!collapsed && (
            <div className="mb-2 rounded-xl bg-white/5 px-3 py-2">
              <p className="truncate text-xs font-bold text-white">{userName}</p>
              <p className="truncate text-[11px] text-white/55">{userSubtitle}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white cursor-pointer",
              collapsed && "justify-center px-2"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#0B0D12] text-white">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <BrandLogo variant="dark" size="sm" href="/" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(false)}
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#0B0E14]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#0B0E14]/80 px-4 backdrop-blur-2xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#34A853]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-white/75">
                {portalLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={notificationsHref}
              className="relative rounded-lg border border-white/15 bg-white/5 p-2 text-white/85 transition hover:bg-white/10 hover:text-white"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EA4335] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-white">{userName}</p>
              <p className="text-[11px] text-white/55">{userSubtitle}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:p-8 lg:pb-8 [&_h1.text-\[\#171717\]]:text-white [&_h2.text-\[\#171717\]]:text-white [&_p.text-\[\#666666\]]:text-white/65 [&_.bg-white]:text-[#171717]">
          {children}
        </main>

        {/* Mobile Bottom Navigation (Intern Portal) */}
        {!pathname.startsWith("/admin") && (
          <nav
            aria-label="Mobile Bottom Navigation"
            className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-[#0B0D12]/95 backdrop-blur-xl lg:hidden"
          >
            {[
              { label: "Home", href: "/intern/dashboard", icon: LayoutDashboard },
              { label: "Projects", href: "/intern/projects", icon: Compass },
              { label: "Progress", href: "/intern/progress", icon: TrendingUp },
              { label: "Certificates", href: "/intern/certificates", icon: Award },
              { label: "Profile", href: "/dashboard/profile", icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/intern/dashboard"
                  ? pathname === "/intern/dashboard"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold transition",
                    isActive ? "text-[#EA4335]" : "text-white/60 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
