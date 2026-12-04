import { Download, FileText, Lock } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatOfferLetterDate } from "@/lib/pdf/offer-letter-pdf";

export default async function InternOfferLetterPage() {
  const ctx = await requireActiveInternContext();
  const admin = createAdminSupabaseClient();

  const { data: authIntern } = await admin
    .from("authorized_interns")
    .select("id, full_name, intern_id, domain:domains(name, accent_color)")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  const { data: letter } = authIntern
    ? await admin
        .from("offer_letters")
        .select("*")
        .eq("authorized_intern_id", authIntern.id)
        .in("document_status", ["generated", "issued"])
        .order("version_number", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const dom = (
    authIntern?.domain
      ? Array.isArray(authIntern.domain)
        ? authIntern.domain[0]
        : authIntern.domain
      : null
  ) as { name?: string; accent_color?: string } | null;

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Official Offer Letter
          </h1>
          <p className="mt-1 text-sm text-white/65">
            View and download your official program offer or enrollment letter.
          </p>
        </div>

        {!letter ? (
          <GeometricCard accentColor="#FBBC05" surface="dark" cut={18} interactive={false}>
            <div className="p-8 text-center">
              <FileText className="mx-auto h-9 w-9 text-white/35" />
              <h2 className="mt-3 font-display text-lg font-bold text-white">
                Offer Letter Not Issued Yet
              </h2>
              <p className="mt-1 text-xs text-white/60">
                Once your program administrator generates and issues your offer letter, it will appear here for download.
              </p>
            </div>
          </GeometricCard>
        ) : (
          <GeometricCard
            accentColor={dom?.accent_color ?? "#4285F4"}
            surface="dark"
            cut={20}
            interactive={false}
          >
            <div className="space-y-6 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-xs font-bold text-[#34A853]">
                    {letter.reference_number}
                  </span>
                  <h2 className="mt-1 font-display text-xl font-bold text-white">
                    {dom?.name ?? "Program"} — Offer / Enrollment Letter
                  </h2>
                  <p className="mt-1 text-xs text-white/60">
                    Issued on {formatOfferLetterDate(letter.issue_date)} · Intern ID:{" "}
                    {letter.intern_id}
                  </p>
                </div>

                <a
                  href="/api/intern/offer-letter/pdf"
                  className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#4285F4] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#3367D6]"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </a>
              </div>

              <div className="overflow-hidden border border-white/15 bg-white">
                <iframe
                  src="/api/intern/offer-letter/pdf?inline=1"
                  title="Your Offer Letter PDF"
                  className="h-[620px] w-full"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-white/55">
                <Lock className="h-3.5 w-3.5 text-[#FBBC05]" />
                <span>
                  An offer letter confirms program enrollment and does not unlock completion certificates.
                </span>
              </div>
            </div>
          </GeometricCard>
        )}
      </div>
    </InternPortalShell>
  );
}
