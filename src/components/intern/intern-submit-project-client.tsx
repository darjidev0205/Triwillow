"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  Loader2,
  Paperclip,
  Save,
  Send,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import type { DomainSubmissionConfig } from "@/services/phase3-submission-service";

interface AttachmentRow {
  id: string;
  file_name: string;
  file_kind: string;
  file_size_bytes: number;
}

interface Props {
  project: {
    id: string;
    code: string;
    title: string;
    difficulty: string;
  };
  domain: { name: string; accent_color: string };
  config: DomainSubmissionConfig;
  initialSubmission: {
    id: string;
    version_number: number;
    status: string;
    project_title: string | null;
    description: string;
    technologies_used: string[];
    learning_outcomes: string | null;
    challenges_faced: string | null;
    github_url: string | null;
    live_url: string | null;
    video_url: string | null;
    drive_url: string | null;
    figma_url: string | null;
    notes: string | null;
    declaration_accepted: boolean;
  } | null;
  initialAttachments: AttachmentRow[];
  latestFeedback: { decision: string; total_score: number; feedback: string } | null;
}

export function InternSubmitProjectClient({
  project,
  domain,
  config,
  initialSubmission,
  initialAttachments,
  latestFeedback,
}: Props) {
  const router = useRouter();
  const isDraft = initialSubmission?.status === "draft";
  const isLocked =
    initialSubmission &&
    ["submitted", "under_review", "resubmitted", "approved"].includes(initialSubmission.status);

  const [submissionId, setSubmissionId] = React.useState<string | undefined>(
    isDraft ? initialSubmission?.id : undefined
  );
  const [projectTitle, setProjectTitle] = React.useState(
    initialSubmission?.project_title || project.title
  );
  const [description, setDescription] = React.useState(initialSubmission?.description || "");
  const [techInput, setTechInput] = React.useState(
    (initialSubmission?.technologies_used ?? []).join(", ")
  );
  const [learningOutcomes, setLearningOutcomes] = React.useState(
    initialSubmission?.learning_outcomes || ""
  );
  const [challengesFaced, setChallengesFaced] = React.useState(
    initialSubmission?.challenges_faced || ""
  );
  const [githubUrl, setGithubUrl] = React.useState(initialSubmission?.github_url || "");
  const [liveUrl, setLiveUrl] = React.useState(initialSubmission?.live_url || "");
  const [videoUrl, setVideoUrl] = React.useState(initialSubmission?.video_url || "");
  const [driveUrl, setDriveUrl] = React.useState(initialSubmission?.drive_url || "");
  const [figmaUrl, setFigmaUrl] = React.useState(initialSubmission?.figma_url || "");
  const [notes, setNotes] = React.useState(initialSubmission?.notes || "");
  const [declaration, setDeclaration] = React.useState(
    Boolean(initialSubmission?.declaration_accepted)
  );
  const [attachments, setAttachments] = React.useState<AttachmentRow[]>(
    isDraft ? initialAttachments : []
  );
  const [uploading, setUploading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [preview, setPreview] = React.useState(false);

  const saveOrSubmit = async (mode: "draft" | "submit"): Promise<string | undefined> => {
    setBusy(true);
    try {
      const res = await fetch("/api/intern/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          mode,
          submissionId,
          project_title: projectTitle,
          description,
          technologies_used: techInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          learning_outcomes: learningOutcomes,
          challenges_faced: challengesFaced,
          github_url: githubUrl,
          live_url: liveUrl,
          video_url: videoUrl,
          drive_url: driveUrl,
          figma_url: figmaUrl,
          notes,
          declaration_accepted: declaration,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save submission.");
        return undefined;
      }
      setSubmissionId(data.submission.id);
      if (mode === "draft") {
        toast.success("Submission draft saved.");
      } else {
        toast.success("Project submitted for evaluation!");
        router.push("/intern/submissions");
        router.refresh();
      }
      return data.submission.id;
    } catch {
      toast.error("Network error.");
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      let activeSubId = submissionId;
      if (!activeSubId) {
        activeSubId = await saveOrSubmit("draft");
        if (!activeSubId) return;
      }

      const fd = new FormData();
      fd.append("submissionId", activeSubId);
      fd.append("file", file);

      const res = await fetch("/api/intern/submissions/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Upload failed.");
        return;
      }
      setAttachments((prev) => [...prev, data.attachment]);
      toast.success(`Uploaded ${file.name}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAttachment = async (attId: string) => {
    const res = await fetch(`/api/intern/submissions/upload?attachmentId=${attId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Unable to remove file.");
      return;
    }
    setAttachments((prev) => prev.filter((a) => a.id !== attId));
  };

  if (preview) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold text-white">Submission Preview</h1>
          <button
            type="button"
            onClick={() => setPreview(false)}
            className="border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-white"
          >
            Back to Form
          </button>
        </div>
        <GeometricCard accentColor={domain.accent_color} surface="dark" cut={16} interactive={false}>
          <div className="space-y-3 p-6 text-sm text-white/80">
            <p className="font-mono text-xs text-[#4285F4]">{project.code}</p>
            <h2 className="font-display text-xl font-bold text-white">{projectTitle}</h2>
            <p>{description}</p>
            {githubUrl && <p>GitHub: {githubUrl}</p>}
            {liveUrl && <p>Live URL: {liveUrl}</p>}
            {figmaUrl && <p>Figma: {figmaUrl}</p>}
            {driveUrl && <p>Drive: {driveUrl}</p>}
            {videoUrl && <p>Demo Video: {videoUrl}</p>}
            <p className="text-xs text-white/55">Attachments: {attachments.length} file(s)</p>
          </div>
        </GeometricCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/intern/projects/${project.id}`}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase text-white/70 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Project Workspace
        </Link>

        {!isLocked && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPreview(true)}
              className="inline-flex items-center gap-1.5 border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-bold text-white"
            >
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => saveOrSubmit("draft")}
              className="inline-flex items-center gap-1.5 border border-[#FBBC05]/40 bg-[#FBBC05]/15 px-3.5 py-2 text-xs font-bold text-[#FBBC05]"
            >
              <Save className="h-3.5 w-3.5" /> Save Draft
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => saveOrSubmit("submit")}
              className="clip-diagonal-cut-sm inline-flex items-center gap-1.5 bg-[#34A853] px-5 py-2 text-xs font-bold uppercase text-white hover:bg-[#2B8A44]"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Submit for Evaluation
            </button>
          </div>
        )}
      </div>

      {/* Reviewer Feedback Banner for Revision Required */}
      {latestFeedback && (
        <div className="border border-[#FBBC05]/40 bg-[#FBBC05]/10 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#FBBC05]">
            <AlertTriangle className="h-4 w-4" />
            Previous Review ({latestFeedback.decision.replace("_", " ")} · {latestFeedback.total_score}/100)
          </div>
          <p className="mt-2 text-sm text-white/90">{latestFeedback.feedback}</p>
        </div>
      )}

      {/* Domain Deliverable Checklist */}
      <GeometricCard accentColor={domain.accent_color} surface="dark" cut={16} interactive={false}>
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-white/80">{project.code}</span>
            <span className="bg-white/10 px-2 py-0.5 text-white">{domain.name}</span>
            <span className="bg-white/10 px-2 py-0.5 uppercase text-white/75">{project.difficulty}</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
            Submit: {project.title}
          </h1>
          <p className="mt-1 text-xs text-white/60">
            {config.label} · Passing Score: {config.passing_score}/100
          </p>
          {config.safety_notice && (
            <p className="mt-2 border border-[#FBBC05]/30 bg-[#FBBC05]/10 px-3 py-2 text-xs text-[#FBBC05]">
              {config.safety_notice}
            </p>
          )}
          <ul className="mt-3 grid gap-1.5 text-xs text-white/80 sm:grid-cols-2">
            {config.deliverable_checklist.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-[#34A853]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </GeometricCard>

      {isLocked ? (
        <div className="border border-[#4285F4]/40 bg-[#4285F4]/10 p-6 text-sm text-white">
          Current submission status: <strong className="uppercase">{initialSubmission?.status.replace("_", " ")}</strong>.{" "}
          <Link href="/intern/submissions" className="font-bold text-[#60A5FA] underline">
            View in My Submissions →
          </Link>
        </div>
      ) : (
        <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
          <div className="grid gap-4 p-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-white/70">Submission Title</label>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-white/70">
                Project Description *
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summarize what you built, architecture decisions, and how to run/verify it..."
                className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] p-3 text-sm text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-white/70">
                Technologies Used (comma-separated)
              </label>
              <input
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-white/70">Learning Outcomes</label>
              <textarea
                rows={3}
                value={learningOutcomes}
                onChange={(e) => setLearningOutcomes(e.target.value)}
                className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-white/70">Challenges Faced</label>
              <textarea
                rows={3}
                value={challengesFaced}
                onChange={(e) => setChallengesFaced(e.target.value)}
                className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] p-3 text-xs text-white"
              />
            </div>

            {config.show_github && (
              <div>
                <label className="block text-xs font-bold uppercase text-white/70">
                  GitHub Repository URL {config.require_github ? "*" : ""}
                </label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
                />
              </div>
            )}

            {config.show_live_url && (
              <div>
                <label className="block text-xs font-bold uppercase text-white/70">
                  Live Deployment URL {config.require_live_url ? "*" : ""}
                </label>
                <input
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://your-app.vercel.app"
                  className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
                />
              </div>
            )}

            {config.show_figma_url && (
              <div>
                <label className="block text-xs font-bold uppercase text-white/70">
                  Figma Project / Prototype URL {config.require_drive_or_figma ? "*" : ""}
                </label>
                <input
                  type="url"
                  value={figmaUrl}
                  onChange={(e) => setFigmaUrl(e.target.value)}
                  placeholder="https://www.figma.com/file/..."
                  className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
                />
              </div>
            )}

            {config.show_drive_url && (
              <div>
                <label className="block text-xs font-bold uppercase text-white/70">
                  Google Drive / Dataset Link
                </label>
                <input
                  type="url"
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
                />
              </div>
            )}

            {config.show_demo_video && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-white/70">
                  Demonstration Video URL {config.require_demo_video ? "*" : ""}
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
                />
              </div>
            )}

            {/* Private File Uploads */}
            {config.allow_file_uploads && (
              <div className="space-y-3 border border-white/10 bg-white/[0.02] p-4 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-white">Supporting Attachments</p>
                    <p className="text-[11px] text-white/55">
                      Max {config.max_file_size_mb} MB · Allowed: {config.allowed_extensions.join(", ")}
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 bg-[#4285F4] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#3367D6]">
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
                    {uploading ? "Uploading..." : "Attach File"}
                    <input
                      type="file"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {attachments.length > 0 && (
                  <ul className="space-y-1.5 text-xs">
                    {attachments.map((a) => (
                      <li
                        key={a.id}
                        className="flex items-center justify-between border border-white/10 bg-[#0B0E14] px-3 py-2"
                      >
                        <span className="truncate text-white/85">
                          {a.file_name} ({Math.ceil(a.file_size_bytes / 1024)} KB)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(a.id)}
                          className="text-[#EA4335] hover:opacity-80"
                          aria-label="Remove attachment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-white/70">Additional Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] p-3 text-xs text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-start gap-2.5 text-xs text-white/85">
                <input
                  type="checkbox"
                  checked={declaration}
                  onChange={(e) => setDeclaration(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I confirm that this submission accurately represents my own original work and follows Triwiilow&apos;s program guidelines.
                </span>
              </label>
            </div>
          </div>
        </GeometricCard>
      )}
    </div>
  );
}
