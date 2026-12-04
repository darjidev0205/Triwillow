"use client";

import * as React from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Users,
  UserCheck,
  MailCheck,
  CreditCard,
  Layers,
  Award,
  Activity,
  Plus,
  Filter,
} from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { formatDate } from "@/lib/utils";

export interface DashboardInternRow {
  id: string;
  intern_id: string | null;
  full_name: string;
  email: string;
  assigned_domain_id: string | null;
  domain_name: string;
  domain_color: string;
  batch_name: string | null;
  authorization_status: string;
  payment_status: string;
  invitation_status: string;
  program_duration_days: number;
  official_start_date: string;
  scheduled_end_date: string;
  created_at: string;
}

export interface DashboardActivityRow {
  id: string;
  title: string;
  description: string | null;
  event_type: string;
  intern_id: string | null;
  actor_type: string;
  created_at: string;
}

const STATUS_BADGE_COLORS: Record<string, string> = {
  active: "#34A853",
  invited: "#4285F4",
  approved: "#4285F4",
  pending_payment: "#FBBC05",
  draft: "#9CA3AF",
  suspended: "#EA4335",
  revoked: "#EA4335",
  archived: "#6B7280",
};

export function AdminPhase1Dashboard({
  interns,
  domains,
  recentActivity,
  certificatesCount,
  auditLogsCount,
}: {
  interns: DashboardInternRow[];
  domains: { id: string; name: string; accent_color: string; is_active: boolean }[];
  recentActivity: DashboardActivityRow[];
  certificatesCount: { pending: number; issued: number };
  auditLogsCount: number;
}) {
  const [domainFilter, setDomainFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [batchFilter, setBatchFilter] = React.useState("all");
  const [dateRangeDays, setDateRangeDays] = React.useState<string>("all");

  const batches = React.useMemo(() => {
    const set = new Set<string>();
    for (const i of interns) {
      if (i.batch_name) set.add(i.batch_name);
    }
    return Array.from(set).sort();
  }, [interns]);

  const filteredInterns = React.useMemo(() => {
    const now = Date.now();
    return interns.filter((item) => {
      if (domainFilter !== "all" && item.assigned_domain_id !== domainFilter) return false;
      if (statusFilter !== "all" && item.authorization_status !== statusFilter) return false;
      if (batchFilter !== "all" && item.batch_name !== batchFilter) return false;
      if (dateRangeDays !== "all") {
        const days = Number(dateRangeDays);
        const createdMs = new Date(item.created_at).getTime();
        if (now - createdMs > days * 24 * 60 * 60 * 1000) return false;
      }
      return true;
    });
  }, [interns, domainFilter, statusFilter, batchFilter, dateRangeDays]);

  const kpis = React.useMemo(() => {
    const active = filteredInterns.filter((i) => i.authorization_status === "active").length;
    const pendingActivation = filteredInterns.filter((i) =>
      ["approved", "invited"].includes(i.authorization_status)
    ).length;
    const pendingPayments = filteredInterns.filter(
      (i) => i.payment_status === "pending"
    ).length;
    const activeDomains = domains.filter((d) => d.is_active !== false).length;

    return [
      {
        label: "Authorized Interns",
        value: filteredInterns.length,
        color: "#4285F4",
        icon: Users,
      },
      {
        label: "Active Interns",
        value: active,
        color: "#34A853",
        icon: UserCheck,
      },
      {
        label: "Pending Activation",
        value: pendingActivation,
        color: "#FBBC05",
        icon: MailCheck,
      },
      {
        label: "Pending Payments",
        value: pendingPayments,
        color: "#EA4335",
        icon: CreditCard,
      },
      {
        label: "Active Domains",
        value: activeDomains,
        color: "#4285F4",
        icon: Layers,
      },
      {
        label: "Certificates Issued",
        value: certificatesCount.issued,
        color: "#34A853",
        icon: Award,
      },
      {
        label: "Admin Actions Logged",
        value: auditLogsCount,
        color: "#FBBC05",
        icon: Activity,
      },
    ];
  }, [filteredInterns, domains, certificatesCount.issued, auditLogsCount]);

  const statusBreakdown = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const i of filteredInterns) {
      map[i.authorization_status] = (map[i.authorization_status] ?? 0) + 1;
    }
    return Object.entries(map).map(([status, count]) => ({ status, count }));
  }, [filteredInterns]);

  const domainDistribution = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const i of filteredInterns) {
      map[i.domain_name] = (map[i.domain_name] ?? 0) + 1;
    }
    return Object.entries(map)
      .map(([name, count]) => ({
        name: name.length > 20 ? `${name.slice(0, 18)}…` : name,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredInterns]);

  const onboardingTrend = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const i of filteredInterns) {
      const month = new Date(i.created_at).toLocaleString("en-US", {
        month: "short",
        year: "2-digit",
      });
      map[month] = (map[month] ?? 0) + 1;
    }
    return Object.entries(map).map(([month, count]) => ({ month, count }));
  }, [filteredInterns]);

  return (
    <div className="space-y-8">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 border border-[#4285F4]/35 bg-[#4285F4]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#4285F4]">
            Phase 1 — Private Intern Access & Governance
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Super Admin Command Center
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Verify payments, approve Google Form candidates, issue Intern IDs, and govern access across{" "}
            {domains.length} tracks.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <TriwiilowButton href="/admin/interns/new" variant="primary" size="compact" arrow="right">
            <Plus className="h-4 w-4" /> Authorize New Intern
          </TriwiilowButton>
          <TriwiilowButton href="/admin/interns" variant="secondary" size="compact" tone="dark">
            Intern Directory
          </TriwiilowButton>
          <TriwiilowButton href="/admin/domains" variant="outline" size="compact" tone="dark">
            Manage Domains
          </TriwiilowButton>
        </div>
      </div>

      {/* Filter Bar */}
      <GeometricCard accentColor="#4285F4" surface="dark" cut={14} interactive={false}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70">
            <Filter className="h-3.5 w-3.5 text-[#4285F4]" />
            Filters
          </div>

          <select
            aria-label="Filter by Date Range"
            value={dateRangeDays}
            onChange={(e) => setDateRangeDays(e.target.value)}
            className="h-9 border border-white/15 bg-[#0B0E14] px-3 text-xs text-white focus:border-[#4285F4] focus:outline-none"
          >
            <option value="all">All Time</option>
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
          </select>

          <select
            aria-label="Filter by Domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="h-9 border border-white/15 bg-[#0B0E14] px-3 text-xs text-white focus:border-[#4285F4] focus:outline-none"
          >
            <option value="all">All Domains ({domains.length})</option>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 border border-white/15 bg-[#0B0E14] px-3 text-xs text-white focus:border-[#4285F4] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_payment">Pending Payment</option>
            <option value="approved">Approved</option>
            <option value="invited">Invited</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="revoked">Revoked</option>
          </select>

          {batches.length > 0 && (
            <select
              aria-label="Filter by Batch"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="h-9 border border-white/15 bg-[#0B0E14] px-3 text-xs text-white focus:border-[#4285F4] focus:outline-none"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          )}
        </div>
      </GeometricCard>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <GeometricCard key={kpi.label} accentColor={kpi.color} surface="dark" cut={14}>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-white/55">
                    {kpi.label}
                  </span>
                  <Icon className="h-4 w-4" style={{ color: kpi.color }} />
                </div>
                <p className="mt-3 font-display text-2xl font-extrabold text-white">{kpi.value}</p>
              </div>
            </GeometricCard>
          );
        })}
      </div>

      {/* Analytics Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <GeometricCard
          accentColor="#4285F4"
          surface="dark"
          cut={18}
          interactive={false}
          className="lg:col-span-2"
        >
          <div className="p-6">
            <h2 className="font-display text-base font-bold text-white">
              Intern Authorization Trend
            </h2>
            <p className="mt-0.5 text-xs text-white/50">Monthly authorized intern onboarding</p>
            <div className="mt-4 h-60 w-full">
              {onboardingTrend.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-white/45">
                  No authorized interns match the current filter.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={onboardingTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#11151D",
                        borderColor: "rgba(255,255,255,0.15)",
                        color: "#FFFFFF",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#4285F4"
                      fill="#4285F4"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </GeometricCard>

        <GeometricCard accentColor="#34A853" surface="dark" cut={18} interactive={false}>
          <div className="p-6">
            <h2 className="font-display text-base font-bold text-white">
              Authorization Status Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-white/50">Active vs pending vs restricted</p>
            <div className="mt-4 h-60 w-full">
              {statusBreakdown.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-white/45">
                  No records available.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusBreakdown}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {statusBreakdown.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_BADGE_COLORS[entry.status] ?? "#4285F4"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#11151D",
                        borderColor: "rgba(255,255,255,0.15)",
                        color: "#FFFFFF",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </GeometricCard>

        <GeometricCard
          accentColor="#FBBC05"
          surface="dark"
          cut={18}
          interactive={false}
          className="lg:col-span-3"
        >
          <div className="p-6">
            <h2 className="font-display text-base font-bold text-white">
              Domain Distribution Across Authorized Interns
            </h2>
            <div className="mt-4 h-60 w-full">
              {domainDistribution.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-white/45">
                  Authorize interns to visualize track distribution.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={domainDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#11151D",
                        borderColor: "rgba(255,255,255,0.15)",
                        color: "#FFFFFF",
                      }}
                    />
                    <Bar dataKey="count" fill="#34A853" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </GeometricCard>
      </div>

      {/* Bottom Split: Recent Interns & Chronological Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GeometricCard accentColor="#4285F4" surface="dark" cut={18} interactive={false}>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">
                Recent Authorized Interns
              </h2>
              <Link href="/admin/interns" className="text-xs font-semibold text-[#4285F4] hover:underline">
                View All →
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {filteredInterns.slice(0, 6).map((row) => (
                <Link
                  key={row.id}
                  href={`/admin/interns/${row.id}`}
                  className="flex items-center justify-between border border-white/10 bg-[#0B0E14] px-3.5 py-2.5 transition hover:border-white/25"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{row.full_name}</p>
                    <p className="truncate text-xs text-white/55">
                      {row.intern_id ?? "Pending ID"} • {row.email} • {row.domain_name}
                    </p>
                  </div>
                  <span
                    className="ml-3 shrink-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                    style={{
                      backgroundColor: `${STATUS_BADGE_COLORS[row.authorization_status] ?? "#4285F4"}25`,
                      color: STATUS_BADGE_COLORS[row.authorization_status] ?? "#4285F4",
                    }}
                  >
                    {row.authorization_status.replace("_", " ")}
                  </span>
                </Link>
              ))}
              {filteredInterns.length === 0 && (
                <p className="py-6 text-center text-xs text-white/45">
                  No authorized interns yet. Click “Authorize New Intern” to onboard the first candidate.
                </p>
              )}
            </div>
          </div>
        </GeometricCard>

        <GeometricCard accentColor="#EA4335" surface="dark" cut={18} interactive={false}>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">
                Recent Chronological Activity
              </h2>
              <Link href="/admin/activity" className="text-xs font-semibold text-[#EA4335] hover:underline">
                Full Timeline →
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {recentActivity.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="border border-white/10 bg-[#0B0E14] px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white">{act.title}</p>
                    <span className="shrink-0 text-[10px] text-white/45">
                      {formatDate(act.created_at)}
                    </span>
                  </div>
                  {act.description && (
                    <p className="mt-0.5 text-xs text-white/55">{act.description}</p>
                  )}
                </div>
              ))}
              {recentActivity.length === 0 && (
                <p className="py-6 text-center text-xs text-white/45">
                  Intern & admin activity events will appear here automatically.
                </p>
              )}
            </div>
          </div>
        </GeometricCard>
      </div>
    </div>
  );
}
