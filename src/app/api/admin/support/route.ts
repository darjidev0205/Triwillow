import { NextResponse } from "next/server";
import { assertApiPermission, createNotification } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

export async function POST(request: Request) {
  const auth = await assertApiPermission("support.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { ticket_id, message, status, is_internal } = await request.json();
  if (!ticket_id) return NextResponse.json({ error: "ticket_id required" }, { status: 400 });

  const admin = createAdminSupabaseClient();
  const { data: ticket } = await admin
    .from("support_tickets")
    .select("*, student:profiles(full_name, email)")
    .eq("id", ticket_id)
    .single();

  if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

  if (message) {
    await admin.from("support_messages").insert({
      ticket_id,
      sender_id: auth.ctx.userId,
      message,
      is_internal: Boolean(is_internal),
    });
  }

  if (status) {
    await admin
      .from("support_tickets")
      .update({ status, assigned_to: auth.ctx.userId })
      .eq("id", ticket_id);
  }

  if (!is_internal && message) {
    const student = ticket.student as { full_name: string; email: string } | null;
    await createNotification({
      userId: ticket.student_id,
      eventType: "support_ticket_updated",
      title: `Support Update (${ticket.ticket_number})`,
      message: message.slice(0, 120),
      linkUrl: "/dashboard/support",
    });

    if (student?.email) {
      await sendTransactionalEmail({
        to: student.email,
        template: "support_ticket_update",
        subject: `Support Ticket Update — ${ticket.ticket_number}`,
        html: buildBrandedEmailHtml(
          `Update on Ticket ${ticket.ticket_number}`,
          `<p>Hi ${student.full_name},</p><p>${message}</p>`
        ),
      });
    }
  }

  return NextResponse.json({ ok: true });
}
