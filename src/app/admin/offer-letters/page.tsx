import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminOfferLettersClient,
  type OfferLetterRow,
} from "@/components/admin/admin-offer-letters-client";

export default async function AdminOfferLettersPage() {
  await requirePermission("students.view");
  const admin = createAdminSupabaseClient();

  const [{ data: letters }, { data: emailEvents }, { data: domains }] = await Promise.all([
    admin
      .from("offer_letters")
      .select(
        "*, intern:authorized_interns(id, full_name, email, batch_name, official_start_date, scheduled_end_date, program_duration_days, domain:domains(id, name))"
      )
      .order("created_at", { ascending: false }),
    admin
      .from("onboarding_email_events")
      .select("offer_letter_id, delivery_status, attempt_count, attempted_at, failure_reason")
      .order("created_at", { ascending: false }),
    admin
      .from("domains")
      .select("id, name")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
  ]);

  const emailMap = new Map<string, OfferLetterRow["latest_email"]>();
  for (const ev of emailEvents ?? []) {
    if (ev.offer_letter_id && !emailMap.has(ev.offer_letter_id)) {
      emailMap.set(ev.offer_letter_id, ev);
    }
  }

  const mapped: OfferLetterRow[] = (letters ?? []).map((l) => {
    const intern = Array.isArray(l.intern) ? l.intern[0] : l.intern;
    const dom = intern?.domain
      ? Array.isArray(intern.domain)
        ? intern.domain[0]
        : intern.domain
      : null;
    return {
      ...l,
      intern: intern ? { ...intern, domain: dom } : null,
      latest_email: emailMap.get(l.id) ?? null,
    };
  });

  return <AdminOfferLettersClient letters={mapped} domains={domains ?? []} />;
}
