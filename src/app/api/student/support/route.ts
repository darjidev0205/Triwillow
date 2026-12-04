import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createTicketSchema, ticketReplySchema } from "@/validators/student";
import crypto from "crypto";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminSupabaseClient();
  const { data: tickets } = await admin
    .from("support_tickets")
    .select("*, messages:support_messages(id, sender_id, message, is_internal, created_at)")
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false });

  const sanitized = (tickets ?? []).map((t) => ({
    ...t,
    messages: (t.messages ?? []).filter((m: { is_internal: boolean }) => !m.is_internal),
  }));

  return NextResponse.json({ tickets: sanitized });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();

  if (body.ticket_id) {
    const parsed = ticketReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const admin = createAdminSupabaseClient();
    const { data: ticket } = await admin
      .from("support_tickets")
      .select("id, student_id")
      .eq("id", parsed.data.ticket_id)
      .eq("student_id", ctx.userId)
      .maybeSingle();

    if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

    await admin.from("support_messages").insert({
      ticket_id: ticket.id,
      sender_id: ctx.userId,
      message: parsed.data.message,
      is_internal: false,
    });
    await admin
      .from("support_tickets")
      .update({ status: "open" })
      .eq("id", ticket.id);

    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const ticketNumber = `SUP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const { data: ticket, error } = await admin
    .from("support_tickets")
    .insert({
      ticket_number: ticketNumber,
      student_id: ctx.userId,
      category: parsed.data.category,
      priority: parsed.data.priority,
      status: "open",
      subject: parsed.data.subject,
    })
    .select("*")
    .single();

  if (error || !ticket) {
    return NextResponse.json({ error: "Could not create support ticket." }, { status: 500 });
  }

  await admin.from("support_messages").insert({
    ticket_id: ticket.id,
    sender_id: ctx.userId,
    message: parsed.data.message,
    is_internal: false,
  });

  return NextResponse.json({ ticket }, { status: 201 });
}
