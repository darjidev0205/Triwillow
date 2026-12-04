"use client";

import * as React from "react";
import { toast } from "sonner";
import { LifeBuoy, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface TicketItem {
  id: string;
  ticket_number: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  created_at: string;
  messages: { id: string; sender_id: string; message: string; created_at: string }[];
}

export default function StudentSupportPage() {
  const [tickets, setTickets] = React.useState<TicketItem[]>([]);
  const [subject, setSubject] = React.useState("");
  const [category, setCategory] = React.useState("project_issue");
  const [priority, setPriority] = React.useState("medium");
  const [message, setMessage] = React.useState("");
  const [replyMap, setReplyMap] = React.useState<Record<string, string>>({});

  const load = React.useCallback(async () => {
    const res = await fetch("/api/student/support");
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets ?? []);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/student/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, category, priority, message }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Unable to create ticket");
      return;
    }
    toast.success("Support ticket created!");
    setSubject("");
    setMessage("");
    load();
  };

  const handleReply = async (ticketId: string) => {
    const replyText = replyMap[ticketId]?.trim();
    if (!replyText) return;
    const res = await fetch("/api/student/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_id: ticketId, message: replyText }),
    });
    if (res.ok) {
      toast.success("Reply sent.");
      setReplyMap((p) => ({ ...p, [ticketId]: "" }));
      load();
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Student Support</h1>
        <p className="text-sm text-[#666666]">Need help with a project, submission, or certificate? Open a support ticket.</p>
      </div>

      <form onSubmit={handleCreate} className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#171717]">New Support Ticket</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="subject">Subject *</Label>
            <Input id="subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs"
              >
                <option value="login_issue">Login Issue</option>
                <option value="program_issue">Program Issue</option>
                <option value="project_issue">Project Issue</option>
                <option value="submission_issue">Submission Issue</option>
                <option value="certificate_issue">Certificate Issue</option>
                <option value="technical_problem">Technical Problem</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="priority">Priority</Label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="msg">Message *</Label>
          <Textarea id="msg" required value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <Button type="submit" variant="primary">Create Ticket</Button>
      </form>

      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">Your Tickets</h2>
        {tickets.length === 0 ? (
          <EmptyState
            icon={<LifeBuoy className="h-5 w-5" />}
            title="No support tickets"
            description="Submit a ticket above whenever you need assistance."
          />
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#4285F4]">{t.ticket_number}</span>
                  <h3 className="font-display text-base font-bold text-[#171717]">{t.subject}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="neutral" className="capitalize">{t.priority}</Badge>
                  <Badge variant={t.status === "resolved" ? "green" : "yellow"} className="capitalize">
                    {t.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4">
                {(t.messages ?? []).map((m) => (
                  <div key={m.id} className="rounded-xl bg-[#F8F9FA] p-3 text-xs">
                    <p className="text-[#171717]">{m.message}</p>
                    <p className="mt-1 text-[10px] text-[#666666]">{formatDate(m.created_at)}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <Input
                  placeholder="Write a reply..."
                  value={replyMap[t.id] ?? ""}
                  onChange={(e) => setReplyMap((p) => ({ ...p, [t.id]: e.target.value }))}
                />
                <Button variant="dark" size="md" onClick={() => handleReply(t.id)}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
