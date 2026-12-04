"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Activity, Shield } from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

export function ActivityFeedClient({
  internActivity,
  adminAuditLogs,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  internActivity: Record<string, any>[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adminAuditLogs: Record<string, any>[];
}) {
  const [tab, setTab] = React.useState<"intern" | "admin">("intern");
  const [query, setQuery] = React.useState("");

  const q = query.trim().toLowerCase();

  const filteredIntern = internActivity.filter((item) => {
    if (!q) return true;
    return (
      String(item.title ?? "").toLowerCase().includes(q) ||
      String(item.description ?? "").toLowerCase().includes(q) ||
      String(item.intern_id ?? "").toLowerCase().includes(q) ||
      String(item.event_type ?? "").toLowerCase().includes(q)
    );
  });

  const filteredAdmin = adminAuditLogs.filter((item) => {
    if (!q) return true;
    return (
      String(item.action ?? "").toLowerCase().includes(q) ||
      String(item.entity_type ?? "").toLowerCase().includes(q) ||
      String(item.reason ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 border border-[#EA4335]/35 bg-[#EA4335]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#EA4335]">
            <Activity className="h-3.5 w-3.5" /> Server-Recorded Activity & Audit
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
            Chronological Activity Timeline
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Track candidate authorizations, email invitations, activations, logins, domain changes, and immutable admin audit trails.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("intern")}
            className={`h-9 border px-4 text-xs font-semibold transition ${
              tab === "intern"
                ? "border-[#4285F4] bg-[#4285F4]/20 text-white"
                : "border-white/15 bg-[#11151D] text-white/60"
            }`}
          >
            Intern Events ({internActivity.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("admin")}
            className={`h-9 border px-4 text-xs font-semibold transition ${
              tab === "admin"
                ? "border-[#EA4335] bg-[#EA4335]/20 text-white"
                : "border-white/15 bg-[#11151D] text-white/60"
            }`}
          >
            Immutable Admin Audit ({adminAuditLogs.length})
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search event, Intern ID, action, or reason..."
          className="h-10 w-full border border-white/15 bg-[#11151D] pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
        />
      </div>

      <GeometricCard
        accentColor={tab === "intern" ? "#4285F4" : "#EA4335"}
        surface="dark"
        cut={18}
        interactive={false}
      >
        <div className="divide-y divide-white/10">
          {tab === "intern" &&
            filteredIntern.map((item) => (
              <div key={item.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-[#4285F4]/35 bg-[#4285F4]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#60A5FA]">
                      {item.event_type}
                    </span>
                    {item.authorized_intern_id && (
                      <Link
                        href={`/admin/interns/${item.authorized_intern_id}`}
                        className="font-mono text-xs font-bold text-[#34A853] hover:underline"
                      >
                        {item.intern_id ?? "View Intern"}
                      </Link>
                    )}
                    <span className="text-sm font-semibold text-white">{item.title}</span>
                  </div>
                  {item.description && (
                    <p className="mt-1 text-xs text-white/60">{item.description}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-white/45">
                  {formatDate(item.created_at)} • {item.actor_type}
                </span>
              </div>
            ))}

          {tab === "admin" &&
            filteredAdmin.map((item) => (
              <div key={item.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Shield className="h-3.5 w-3.5 text-[#EA4335]" />
                    <span className="font-mono text-xs font-bold text-white">{item.action}</span>
                    <span className="text-xs text-white/50">
                      ({item.entity_type} {item.entity_id ? `#${String(item.entity_id).slice(0, 8)}` : ""})
                    </span>
                  </div>
                  {item.reason && <p className="mt-1 text-xs text-white/60">Reason: {item.reason}</p>}
                </div>
                <span className="shrink-0 text-xs text-white/45">
                  {formatDate(item.created_at)}
                </span>
              </div>
            ))}

          {((tab === "intern" && filteredIntern.length === 0) ||
            (tab === "admin" && filteredAdmin.length === 0)) && (
            <p className="px-6 py-12 text-center text-sm text-white/45">
              No matching activity records found.
            </p>
          )}
        </div>
      </GeometricCard>
    </div>
  );
}
