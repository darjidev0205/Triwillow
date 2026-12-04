"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

interface EnrollmentRow {
  id: string;
  authorized_intern_id?: string | null;
  status: string;
  official_start_date: string;
  scheduled_end_date: string;
  program_duration_days?: number;
  batch_name?: string | null;
  admin_restriction: boolean;
  student: { full_name: string; email: string } | null;
  program: { title: string } | null;
  domain: { name: string } | null;
  authorized_intern?: { intern_id: string | null } | null;
}

export function AdminEnrollmentsClient({
  enrollments,
  mentors,
}: {
  enrollments: EnrollmentRow[];
  mentors: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [selectedMentor, setSelectedMentor] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const visible = enrollments.filter(
    (e) => statusFilter === "all" || e.status === statusFilter
  );

  const updateStatus = async (enrollmentId: string, status: string) => {
    setBusyId(enrollmentId);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollment_id: enrollmentId, status }),
      });
      if (res.ok) {
        toast.success(`Enrollment status set to ${status}.`);
        router.refresh();
      } else {
        const d = await res.json();
        toast.error(d.error || "Update failed.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const assignMentor = async (enrollmentId: string) => {
    const mentorId = selectedMentor[enrollmentId];
    if (!mentorId) return;
    setBusyId(enrollmentId);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollment_id: enrollmentId, mentor_id: mentorId }),
      });
      if (res.ok) {
        toast.success("Mentor assigned to enrollment.");
        router.refresh();
      } else {
        const d = await res.json();
        toast.error(d.error || "Could not assign mentor.");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 border border-white/15 bg-[#11151D] px-3 text-xs text-white"
        >
          <option value="all">All Statuses ({enrollments.length})</option>
          <option value="pending_activation">Pending Activation</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
          <option value="expired">Expired</option>
          <option value="withdrawn">Withdrawn</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <GeometricCard accentColor="#34A853" surface="dark" cut={18} interactive={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#080B10] text-[11px] font-bold uppercase tracking-wider text-white/55">
              <tr>
                <th className="px-4 py-3.5">Intern / Student</th>
                <th className="px-4 py-3.5">Domain / Track</th>
                <th className="px-4 py-3.5">Timeline</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Mentor (Phase 2)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {visible.map((enr) => (
                <tr key={enr.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3.5">
                    {enr.authorized_intern_id ? (
                      <Link
                        href={`/admin/interns/${enr.authorized_intern_id}`}
                        className="font-semibold text-white hover:text-[#4285F4]"
                      >
                        {enr.student?.full_name ?? "Intern"}
                      </Link>
                    ) : (
                      <span className="font-semibold text-white">
                        {enr.student?.full_name ?? "Student"}
                      </span>
                    )}
                    <p className="text-xs text-white/55">
                      {enr.authorized_intern?.intern_id ? `${enr.authorized_intern.intern_id} • ` : ""}
                      {enr.student?.email}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-white/80">
                    {enr.domain?.name ?? enr.program?.title ?? "Assigned Track"}
                    {enr.batch_name && (
                      <p className="mt-0.5 text-[11px] text-white/45">Batch: {enr.batch_name}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-white/65">
                    {formatDate(enr.official_start_date)} → {formatDate(enr.scheduled_end_date)}
                    {enr.program_duration_days ? ` (${enr.program_duration_days}d)` : ""}
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label="Enrollment status"
                      disabled={busyId === enr.id}
                      value={enr.status}
                      onChange={(e) => updateStatus(enr.id, e.target.value)}
                      className="h-8 border border-white/15 bg-[#0B0E14] px-2 text-xs text-white"
                    >
                      <option value="pending_activation">Pending Activation</option>
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="completed">Completed</option>
                      <option value="expired">Expired</option>
                      <option value="withdrawn">Withdrawn</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedMentor[enr.id] ?? ""}
                        onChange={(e) =>
                          setSelectedMentor((prev) => ({ ...prev, [enr.id]: e.target.value }))
                        }
                        className="h-8 border border-white/15 bg-[#0B0E14] px-2 text-xs text-white"
                      >
                        <option value="">Assign mentor...</option>
                        {mentors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.full_name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busyId === enr.id || !selectedMentor[enr.id]}
                        onClick={() => assignMentor(enr.id)}
                        className="h-8 border border-white/15 bg-white/5 px-2.5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                      >
                        Save
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-white/45">
                    No enrollments found for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GeometricCard>
    </div>
  );
}
