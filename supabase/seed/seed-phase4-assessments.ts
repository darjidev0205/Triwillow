import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

interface SeedQuestion {
  question_type: "mcq" | "multi_select" | "true_false" | "short_answer";
  prompt: string;
  marks: number;
  options?: Array<{ key: string; text: string }>;
  correct_keys?: string[];
  expected_keywords?: string[];
  explanation: string;
}

const DOMAIN_ASSESSMENTS: Record<
  string,
  { title: string; description: string; questions: SeedQuestion[] }
> = {
  "full-stack-web-development": {
    title: "Full Stack Web Development — Final Assessment",
    description: "Covers REST/API design, authentication, database modeling, and frontend state.",
    questions: [
      {
        question_type: "mcq",
        prompt: "Which HTTP status code is most appropriate when an authenticated user lacks permission for a resource?",
        marks: 20,
        options: [
          { key: "A", text: "401 Unauthorized" },
          { key: "B", text: "403 Forbidden" },
          { key: "C", text: "404 Not Found" },
          { key: "D", text: "422 Unprocessable Entity" },
        ],
        correct_keys: ["B"],
        explanation: "401 indicates missing/invalid authentication, whereas 403 indicates valid authentication without authorization.",
      },
      {
        question_type: "multi_select",
        prompt: "Which practices help prevent SQL injection and XSS in modern web applications?",
        marks: 20,
        options: [
          { key: "A", text: "Parameterized queries / prepared statements" },
          { key: "B", text: "Concatenating user input directly into SQL strings" },
          { key: "C", text: "Context-aware output encoding and CSP headers" },
          { key: "D", text: "Disabling server-side input validation" },
        ],
        correct_keys: ["A", "C"],
        explanation: "Parameterized queries prevent SQL injection, and output encoding plus CSP mitigate XSS.",
      },
      {
        question_type: "true_false",
        prompt: "Row Level Security (RLS) policies in PostgreSQL are enforced at the database layer even when queries come through client SDKs.",
        marks: 20,
        options: [
          { key: "TRUE", text: "True" },
          { key: "FALSE", text: "False" },
        ],
        correct_keys: ["TRUE"],
        explanation: "RLS runs inside PostgreSQL for non-superuser/non-bypass roles regardless of the client.",
      },
      {
        question_type: "mcq",
        prompt: "Why should sensitive secret keys (such as database service role keys) never be prefixed with NEXT_PUBLIC_?",
        marks: 20,
        options: [
          { key: "A", text: "They are bundled into client-side JavaScript and exposed to browsers" },
          { key: "B", text: "Next.js refuses to compile CSS files" },
          { key: "C", text: "They expire after 5 minutes" },
          { key: "D", text: "PostgreSQL cannot read uppercase environment variables" },
        ],
        correct_keys: ["A"],
        explanation: "NEXT_PUBLIC_ variables are inlined into browser bundles.",
      },
      {
        question_type: "short_answer",
        prompt: "Explain why idempotency keys are important when processing form submissions or payment/completion webhooks.",
        marks: 20,
        expected_keywords: ["duplicate", "retry", "once", "idempotent"],
        explanation: "Idempotency prevents duplicate side effects when clients or webhooks retry requests.",
      },
    ],
  },
  cybersecurity: {
    title: "Cybersecurity (Authorized Defensive) — Final Assessment",
    description: "Focuses strictly on authorized environments, defensive security, least privilege, and ethical practices.",
    questions: [
      {
        question_type: "mcq",
        prompt: "Before conducting any security assessment on a network or application, what is mandatory?",
        marks: 20,
        options: [
          { key: "A", text: "Explicit written authorization and defined scope" },
          { key: "B", text: "Running automated scanners first to check if ports are open" },
          { key: "C", text: "Testing only during weekends without notifying owners" },
          { key: "D", text: "Publishing findings on social media immediately" },
        ],
        correct_keys: ["A"],
        explanation: "Ethical and legal security testing always requires explicit written authorization and scope.",
      },
      {
        question_type: "multi_select",
        prompt: "Which defensive controls align with the Principle of Least Privilege?",
        marks: 20,
        options: [
          { key: "A", text: "Granting role-based permissions limited to required tasks" },
          { key: "B", text: "Using separate non-privileged accounts for daily operations" },
          { key: "C", text: "Sharing one super-admin credential across all team members" },
          { key: "D", text: "Periodic access reviews and revoking unused tokens" },
        ],
        correct_keys: ["A", "B", "D"],
        explanation: "Least privilege restricts access to minimum needed permissions and audits credentials regularly.",
      },
      {
        question_type: "true_false",
        prompt: "Storing passwords with a slow adaptive hash such as Argon2id or bcrypt is safer than plain SHA-256.",
        marks: 20,
        options: [
          { key: "TRUE", text: "True" },
          { key: "FALSE", text: "False" },
        ],
        correct_keys: ["TRUE"],
        explanation: "Adaptive salted password hashes resist brute-force and GPU cracking.",
      },
      {
        question_type: "mcq",
        prompt: "In an authorized defensive lab, what is the primary goal of log correlation and SIEM alerting?",
        marks: 20,
        options: [
          { key: "A", text: "Detecting anomalous activity early and accelerating incident response" },
          { key: "B", text: "Deleting audit trails to save disk space" },
          { key: "C", text: "Bypassing firewall rules" },
          { key: "D", text: "Disabling TLS encryption on internal traffic" },
        ],
        correct_keys: ["A"],
        explanation: "Centralized log correlation enables timely detection and containment of security incidents.",
      },
      {
        question_type: "short_answer",
        prompt: "Describe two defensive steps to remediate an exposed API secret found in a repository.",
        marks: 20,
        expected_keywords: ["revoke", "rotate", "audit", "secret"],
        explanation: "Immediately revoke/rotate the exposed key, audit access logs, and move secrets to environment/vault storage.",
      },
    ],
  },
};

function buildGenericDomainQuestions(domainName: string): SeedQuestion[] {
  return [
    {
      question_type: "mcq",
      prompt: `In ${domainName}, what is the primary purpose of version-controlled deliverables and reproducible documentation?`,
      marks: 25,
      options: [
        { key: "A", text: "Enabling peer review, traceability, and reliable deployment or handoff" },
        { key: "B", text: "Avoiding testing and quality checks" },
        { key: "C", text: "Hiding project requirements from stakeholders" },
        { key: "D", text: "Replacing all security controls" },
      ],
      correct_keys: ["A"],
      explanation: "Version control and documentation ensure traceability, reviewability, and repeatable outcomes.",
    },
    {
      question_type: "true_false",
      prompt: `Validating edge cases, inputs, and deliverable requirements before final submission improves review outcomes in ${domainName}.`,
      marks: 25,
      options: [
        { key: "TRUE", text: "True" },
        { key: "FALSE", text: "False" },
      ],
      correct_keys: ["TRUE"],
      explanation: "Pre-submission verification catches defects early.",
    },
    {
      question_type: "multi_select",
      prompt: `Which practices demonstrate professional engineering and execution standards in ${domainName}?`,
      marks: 25,
      options: [
        { key: "A", text: "Clear problem framing and documented architecture/workflow decisions" },
        { key: "B", text: "Testing against acceptance criteria before marking milestones complete" },
        { key: "C", text: "Submitting unverified work without explanation" },
        { key: "D", text: "Respecting data privacy, licensing, and ethical boundaries" },
      ],
      correct_keys: ["A", "B", "D"],
      explanation: "Clear documentation, verification, and ethical compliance are core professional standards.",
    },
    {
      question_type: "short_answer",
      prompt: `Summarize the most important quality check you perform before delivering a ${domainName} project to a reviewer or client.`,
      marks: 25,
      expected_keywords: ["test", "verify", "review", "document", "requirement"],
      explanation: "Reviewers look for verified requirements, testing evidence, and clear documentation.",
    },
  ];
}

async function main() {
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: domains, error } = await admin.from("domains").select("id, name, slug");
  if (error || !domains) throw error ?? new Error("No domains found");

  for (const domain of domains) {
    const slug = `${domain.slug}-final-assessment`;
    const custom = DOMAIN_ASSESSMENTS[domain.slug];
    const title = custom?.title ?? `${domain.name} — Final Assessment`;
    const description =
      custom?.description ??
      `Domain-specific final evaluation covering practical concepts, execution standards, and quality checks for ${domain.name}.`;
    const questions = custom?.questions ?? buildGenericDomainQuestions(domain.name);

    const { data: existing } = await admin
      .from("assessments")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existing) continue;

    const { data: assessment, error: insErr } = await admin
      .from("assessments")
      .insert({
        domain_id: domain.id,
        title,
        slug,
        description,
        assessment_mode: "objective_and_practical",
        passing_percentage: 70,
        time_limit_minutes: 30,
        question_count: questions.length,
        randomize_questions: true,
        randomize_options: true,
        max_attempts: 3,
        retake_cooldown_hours: 12,
        status: "published",
      })
      .select("id")
      .single();

    if (insErr || !assessment) {
      console.error(`Failed to seed assessment for ${domain.slug}:`, insErr?.message);
      continue;
    }

    let order = 1;
    let totalMarks = 0;
    for (const q of questions) {
      totalMarks += q.marks;
      const { data: qRow } = await admin
        .from("assessment_questions")
        .insert({
          assessment_id: assessment.id,
          question_type: q.question_type,
          prompt: q.prompt,
          marks: q.marks,
          display_order: order++,
        })
        .select("id")
        .single();

      if (!qRow) continue;

      if (q.options?.length) {
        await admin.from("assessment_answer_options").insert(
          q.options.map((opt, idx) => ({
            question_id: qRow.id,
            option_key: opt.key,
            option_text: opt.text,
            display_order: idx + 1,
          }))
        );
      }

      await admin.from("assessment_answer_keys").insert({
        question_id: qRow.id,
        correct_option_keys: q.correct_keys ?? [],
        expected_keywords: q.expected_keywords ?? [],
        explanation: q.explanation,
      });
    }

    const { data: ver } = await admin
      .from("assessment_versions")
      .insert({
        assessment_id: assessment.id,
        version_number: 1,
        title,
        instructions: "Read each question carefully. Answers are auto-saved.",
        passing_percentage: 70,
        time_limit_minutes: 30,
        total_marks: totalMarks,
        snapshot: { question_count: questions.length },
      })
      .select("id")
      .single();

    if (ver) {
      await admin.from("assessments").update({ active_version_id: ver.id }).eq("id", assessment.id);
    }
  }

  console.log(`Seeded Phase 4 assessments for ${domains.length} domains.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
