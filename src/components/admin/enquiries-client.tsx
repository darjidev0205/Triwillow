"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface EnquiryRow {
  id: string;
  reference_id: string;
  full_name: string;
  company_name: string | null;
  email: string;
  phone: string;
  service_name: string;
  project_description: string;
  estimated_budget: string;
  expected_timeline: string;
  status: string;
  created_at: string;
}

const ENQUIRY_STATUSES = [
  "new",
  "contacted",
  "consultation_scheduled",
  "proposal_sent",
  "negotiation",
  "accepted",
  "rejected",
  "completed",
];

export function AdminEnquiriesClient({ rows }: { rows: EnquiryRow[] }) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [noteInput, setNoteInput] = React.useState<Record<string, string>>({});

  const filtered = rows.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.reference_id.toLowerCase().includes(q) ||
        r.full_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.service_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const updateEnquiry = async (enquiryId: string, payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enquiry_id: enquiryId, ...payload }),
    });
    if (res.ok) {
      toast.success("Enquiry updated.");
      setNoteInput((p) => ({ ...p, [enquiryId]: "" }));
      router.refresh();
    } else {
      toast.error("Update failed.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-1 flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute top-3 left-3 h-4 w-4 text-[#666666]" />
            <Input
              placeholder="Search reference ID, client, email, or service..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
          >
            <option value="all">All Statuses</option>
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <Button variant="outline" size="sm" asChild>
          <a href="/api/admin/enquiries?format=csv">
            <Download className="h-4 w-4" /> Export CSV
          </a>
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No client enquiries found" description="Submitted quotation requests appear here." />
      ) : (
        <div className="space-y-4">
          {filtered.map((enq) => (
            <div key={enq.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#4285F4]">
                      {enq.reference_id}
                    </span>
                    <Badge variant="neutral" className="capitalize">
                      {enq.status.replace(/_/g, " ")}
                    </Badge>
                    <span className="text-xs text-[#666666]">{formatDate(enq.created_at)}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-[#171717]">
                    {enq.full_name} {enq.company_name ? `— ${enq.company_name}` : ""}
                  </h3>
                  <p className="text-xs text-[#666666]">
                    {enq.email} • {enq.phone} • <strong>{enq.service_name}</strong>
                  </p>
                  <p className="mt-2 text-sm text-[#374151]">{enq.project_description}</p>
                  <p className="mt-2 text-xs text-[#666666]">
                    Budget: <strong>{enq.estimated_budget}</strong> • Timeline:{" "}
                    <strong>{enq.expected_timeline}</strong>
                  </p>
                </div>

                <select
                  value={enq.status}
                  onChange={(e) => updateEnquiry(enq.id, { status: e.target.value })}
                  className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-semibold capitalize"
                >
                  {ENQUIRY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 flex gap-2 border-t border-[#E5E7EB] pt-3">
                <Input
                  placeholder="Add private internal note..."
                  value={noteInput[enq.id] ?? ""}
                  onChange={(e) => setNoteInput((p) => ({ ...p, [enq.id]: e.target.value }))}
                  className="h-9 text-xs"
                />
                <Button
                  variant="dark"
                  size="sm"
                  onClick={() => {
                    const txt = noteInput[enq.id]?.trim();
                    if (txt) updateEnquiry(enq.id, { note: txt });
                  }}
                >
                  Save Note
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
