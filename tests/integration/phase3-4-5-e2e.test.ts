import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { generateCertificatePdfBuffer } from "../../src/lib/certificate-pdf";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function run() {
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  console.log("1. Verifying 17 domains, 217+ projects, completion rules, and seeded assessments...");
  const [
    { count: domainCount },
    { count: projectCount },
    { count: ruleCount },
    { count: assessmentCount },
    { data: buckets },
  ] = await Promise.all([
    admin.from("domains").select("id", { count: "exact", head: true }),
    admin.from("projects").select("id", { count: "exact", head: true }),
    admin.from("program_completion_rules").select("id", { count: "exact", head: true }),
    admin.from("assessments").select("id", { count: "exact", head: true }),
    admin.storage.listBuckets(),
  ]);

  assert.ok((domainCount ?? 0) >= 17, `Expected >= 17 domains, got ${domainCount}`);
  assert.ok((projectCount ?? 0) >= 200, `Expected >= 200 projects, got ${projectCount}`);
  assert.ok((ruleCount ?? 0) >= 17, `Expected >= 17 completion rules, got ${ruleCount}`);
  assert.ok((assessmentCount ?? 0) >= 17, `Expected >= 17 assessments, got ${assessmentCount}`);

  const submissionsBucket = buckets?.find((b) => b.id === "submissions");
  const certificatesBucket = buckets?.find((b) => b.id === "certificates");
  assert.ok(submissionsBucket && submissionsBucket.public === false, "submissions bucket must be private");
  assert.ok(certificatesBucket && certificatesBucket.public === false, "certificates bucket must be private");

  console.log("2. Verifying collision-safe TRW-CERT-YYYY-XXXXXX generator...");
  const { data: ref1, error: refErr1 } = await admin.rpc("next_certificate_reference", { p_year: 2026 });
  const { data: ref2, error: refErr2 } = await admin.rpc("next_certificate_reference", { p_year: 2026 });
  assert.ok(!refErr1 && !refErr2, "next_certificate_reference RPC failed");
  assert.match(String(ref1), /^TRW-CERT-2026-\d{6}$/);
  assert.notEqual(ref1, ref2, "Certificate references must be strictly unique");

  console.log("3. Verifying Phase 5 sample PDF + private storage upload/download roundtrip...");
  const samplePdf = await generateCertificatePdfBuffer({
    verification_id: "TEST-INTEGRATION-QR-001",
    certificate_reference: String(ref1),
    student_full_name: "Integration Test Candidate",
    intern_id: "TW-TEST-0001",
    domain_name: "Full Stack Web Development",
    program_name: "Full Stack Internship",
    duration_label: "45 Days",
    credential_type: "supervised_internship",
    official_start_date: "2026-01-01",
    scheduled_end_date: "2026-02-15",
    actual_completion_date: "2026-02-14",
    issue_date: "2026-02-15",
    signatory_name: "Dev",
    signatory_title: "Head — Triwiilow",
    status: "issued",
    isSample: true,
  });

  const testPath = `test-integration/${Date.now()}.pdf`;
  const { error: upErr } = await admin.storage
    .from("certificates")
    .upload(testPath, samplePdf, { contentType: "application/pdf", upsert: true });
  assert.ok(!upErr, `Storage upload failed: ${upErr?.message}`);

  const { data: dlBlob, error: dlErr } = await admin.storage
    .from("certificates")
    .download(testPath);
  assert.ok(!dlErr && dlBlob, "Storage download failed");
  const dlBytes = Buffer.from(await dlBlob.arrayBuffer());
  assert.equal(dlBytes.subarray(0, 5).toString("ascii"), "%PDF-");

  await admin.storage.from("certificates").remove([testPath]);

  console.log("4. Verifying RLS & answer-key isolation (anon client cannot read assessment_answer_keys or certificates)...");
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const [{ data: anonKeys }, { data: anonCerts }] = await Promise.all([
    anon.from("assessment_answer_keys").select("id").limit(1),
    anon.from("certificates").select("id").limit(1),
  ]);
  assert.equal((anonKeys ?? []).length, 0, "Anon client must never read assessment_answer_keys");
  assert.equal((anonCerts ?? []).length, 0, "Anon client must never read private certificates table");

  console.log("ALL PHASE 3, 4 & 5 INTEGRATION CHECKS PASSED.");
}

run().catch((err) => {
  console.error("Integration test failed:", err);
  process.exit(1);
});
