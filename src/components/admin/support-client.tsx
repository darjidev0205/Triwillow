"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface AdminTicketRow {
  id: string;
  ticket_number: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  created_at: string;
  student: { full_name: string; email: string } | null;
  messages: { id: string; message: string; is_internal: boolean; created_at: string }[];
}

export function AdminSupportClient({ tickets }: { tickets: AdminTicketRow[] }) {
  const router = useRouter();
  const [replyText, setReplyText] = React.useState<Record<string, string>>({});

  const updateTicket = async (
    ticketId: string,
    payload: { message?: string; status?: string; is_internal?: boolean }
  ) => {
    const res = await fetch("/api/admin/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_id: ticketId, ...payload }),
    });
    if (res.ok) {
      toast.success("Support ticket updated.");
      setReplyText((p) => ({ ...p, [ticketId]: "" }));
      router.refresh();
    } else {
      toast.error("Failed to update ticket.");
    }
  };

  if (tickets.length === 0) {
    return <EmptyState title="No support tickets" description="Student support requests appear here." />;
  }

  return (
    <div className="space-y-4">
      {tickets.map((t) => (
        <div key={t.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-bold text-[#4285F4]">{t.ticket_number}</span>
              <h3 className="font-display text-base font-bold text-[#171717]">{t.subject}</h3>
              <p className="text-xs text-[#666666]">
                {t.student?.full_name} ({t.student?.email}) • {t.category.replace(/_/g, " ")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="neutral" className="capitalize">{t.priority}</Badge>
              <select
                value={t.status}
                onChange={(e) => updateTicket(t.id, { status: e.target.value })}
                className="h-8 rounded border border-[#E5E7EB] bg-white px-2 text-xs font-semibold capitalize"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting_for_student">Waiting for Student</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-3">
            {t.messages.map((m) => (
              <div key={m.id} className="rounded-xl bg-[#F8F9FA] p-3 text-xs">
                <p className="text-[#171717]">{m.message}</p>
                <p className="mt-1 text-[10px] text-[#666666]">{formatDate(m.created_at)}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex gap-2">
            <Input
              placeholder="Reply to student..."
              value={replyText[t.id] ?? ""}
              onChange={(e) => setReplyText((p) => ({ ...p, [t.id]: e.target.value }))}
            />
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                const msg = replyText[t.id]?.trim();
                if (msg) updateTicket(t.id, { message: msg, status: "waiting_for_student" });
              }}
            >
              <Send className="h-4 w-4" /> Reply
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
