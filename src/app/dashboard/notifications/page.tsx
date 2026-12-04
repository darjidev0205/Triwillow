"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import type { NotificationItem } from "@/types/database";
import { toast } from "sonner";

export default function StudentNotificationsPage() {
  const [items, setItems] = React.useState<NotificationItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/student/notifications");
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications ?? []);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id?: string) => {
    await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { notification_id: id } : { mark_all: true }),
    });
    toast.success(id ? "Marked as read" : "All notifications marked as read");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171717]">Notifications</h1>
          <p className="text-sm text-[#666666]">Real-time updates on applications, reviews, and credentials.</p>
        </div>
        {items.some((n) => !n.is_read) && (
          <Button variant="outline" size="sm" onClick={() => markRead()}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-[#E5E7EB]/60" />
          <div className="h-20 animate-pulse rounded-2xl bg-[#E5E7EB]/60" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No notifications yet"
          description="Application updates, mentor feedback, and certificate notifications appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center ${
                n.is_read ? "border-[#E5E7EB] bg-white" : "border-[#4285F4]/40 bg-[#4285F4]/5"
              }`}
            >
              <div>
                <p className="text-sm font-bold text-[#171717]">{n.title}</p>
                <p className="mt-1 text-xs text-[#666666]">{n.message}</p>
                <p className="mt-1 text-[11px] text-[#666666]">{formatDate(n.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                {n.link_url && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={n.link_url}>Open</Link>
                  </Button>
                )}
                {!n.is_read && (
                  <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                    Mark Read
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
