"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Play, Upload, Send, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface SubmissionHistoryItem {
  id: string;
  version_number: number;
  status: string;
  github_url: string | null;
  live_url: string | null;
  submitted_at: string;
  reviews?: {
    id: string;
    decision: string;
    total_score: number;
    feedback: string;
    reviewed_at: string;
  }[];
}

export function ProjectSubmissionPanel({
  enrollmentProjectId,
  status,
  submissionConfig,
  submissions,
}: {
  enrollmentProjectId: string;
  status: string;
  submissionConfig: {
    require_github?: boolean;
    require_live_url?: boolean;
    allow_drive_url?: boolean;
    allow_video_url?: boolean;
    allow_zip?: boolean;
    allow_pdf?: boolean;
  };
  submissions: SubmissionHistoryItem[];
}) {
  const router = useRouter();
  const [starting, setStarting] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [showForm, setShowForm] = React.useState(status === "revision_required");

  const [githubUrl, setGithubUrl] = React.useState("");
  const [liveUrl, setLiveUrl] = React.useState("");
  const [driveUrl, setDriveUrl] = React.useState("");
  const [videoUrl, setVideoUrl] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [screenshots, setScreenshots] = React.useState<FileList | null>(null);
  const [pdfReport, setPdfReport] = React.useState<File | null>(null);
  const [zipArchive, setZipArchive] = React.useState<File | null>(null);

  const handleStart = async () => {
    setStarting(true);
    try {
      const res = await fetch(`/api/student/projects/${enrollmentProjectId}/start`, {
        method: "POST",
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Unable to start project.");
        return;
      }
      toast.success("Project started! You can submit when ready.");
      setShowForm(true);
      router.refresh();
    } finally {
      setStarting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("enrollment_project_id", enrollmentProjectId);
      fd.append("github_url", githubUrl);
      fd.append("live_url", liveUrl);
      fd.append("drive_url", driveUrl);
      fd.append("video_url", videoUrl);
      fd.append("description", description);
      fd.append("notes", notes);
      if (screenshots) {
        Array.from(screenshots).slice(0, 5).forEach((f) => fd.append("screenshots", f));
      }
      if (pdfReport) fd.append("pdf_report", pdfReport);
      if (zipArchive) fd.append("zip_archive", zipArchive);

      const res = await fetch("/api/student/submissions", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Submission failed.");
        return;
      }

      toast.success("Project submitted for mentor evaluation!");
      setShowForm(false);
      setDescription("");
      setNotes("");
      router.refresh();
    } catch {
      toast.error("Network error while submitting project.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-wrap gap-3">
        {status === "available" && (
          <Button variant="blue" onClick={handleStart} disabled={starting}>
            {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Start Project
          </Button>
        )}
        {status !== "approved" && (
          <Button variant="primary" onClick={() => setShowForm((s) => !s)}>
            <Send className="h-4 w-4" />
            {status === "revision_required" || submissions.length > 0
              ? "Resubmit Project"
              : "Submit Project"}
          </Button>
        )}
      </div>

      {/* Submission Form */}
      {showForm && status !== "approved" && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#4285F4]/30 bg-white p-6"
        >
          <h3 className="font-display text-lg font-bold text-[#171717]">
            Submit Project Deliverable
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="github_url">
                GitHub Repository URL {submissionConfig.require_github ? "*" : "(optional)"}
              </Label>
              <Input
                id="github_url"
                type="url"
                required={Boolean(submissionConfig.require_github)}
                placeholder="https://github.com/username/project"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="live_url">
                Live Website / Deployment URL {submissionConfig.require_live_url ? "*" : "(optional)"}
              </Label>
              <Input
                id="live_url"
                type="url"
                required={Boolean(submissionConfig.require_live_url)}
                placeholder="https://your-project.vercel.app"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
              />
            </div>
            {submissionConfig.allow_drive_url !== false && (
              <div className="space-y-1.5">
                <Label htmlFor="drive_url">Google Drive URL (optional)</Label>
                <Input
                  id="drive_url"
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                />
              </div>
            )}
            {submissionConfig.allow_video_url !== false && (
              <div className="space-y-1.5">
                <Label htmlFor="video_url">Video Walkthrough URL (optional)</Label>
                <Input
                  id="video_url"
                  type="url"
                  placeholder="https://loom.com/... or YouTube unlisted"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Project Summary & Testing Instructions *</Label>
            <Textarea
              id="description"
              required
              minLength={20}
              placeholder="Describe what you built, architecture decisions, and how a mentor should test it..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Additional Notes (optional)</Label>
            <Input
              id="notes"
              placeholder="Known limitations or extra challenges completed"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="screenshots">Screenshots (PNG/JPG/WebP, max 5)</Label>
              <input
                id="screenshots"
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setScreenshots(e.target.files)}
                className="block w-full text-xs text-[#666666] file:mr-3 file:rounded-lg file:border file:border-[#E5E7EB] file:bg-[#F8F9FA] file:px-3 file:py-1.5 file:text-xs file:font-semibold"
              />
            </div>

            {submissionConfig.allow_pdf !== false && (
              <div className="space-y-1.5">
                <Label htmlFor="pdf_report">PDF Report (optional)</Label>
                <input
                  id="pdf_report"
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfReport(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-[#666666] file:mr-3 file:rounded-lg file:border file:border-[#E5E7EB] file:bg-[#F8F9FA] file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                />
              </div>
            )}

            {submissionConfig.allow_zip && (
              <div className="space-y-1.5">
                <Label htmlFor="zip_archive">ZIP Archive (optional)</Label>
                <input
                  id="zip_archive"
                  type="file"
                  accept=".zip,application/zip"
                  onChange={(e) => setZipArchive(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-[#666666] file:mr-3 file:rounded-lg file:border file:border-[#E5E7EB] file:bg-[#F8F9FA] file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                />
              </div>
            )}
          </div>

          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Uploading Submission...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" /> Submit Version
              </>
            )}
          </Button>
        </form>
      )}

      {/* Version & Feedback History */}
      {submissions.length > 0 && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#171717]">
            <MessageSquare className="h-4 w-4 text-[#4285F4]" />
            Submission & Mentor Feedback History
          </h3>
          <div className="mt-4 space-y-4">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#171717]">
                    Version v{sub.version_number} • {formatDate(sub.submitted_at)}
                  </span>
                  <Badge
                    variant={
                      sub.status === "approved"
                        ? "green"
                        : sub.status === "revision_required" || sub.status === "rejected"
                          ? "red"
                          : "yellow"
                    }
                    className="capitalize"
                  >
                    {sub.status.replace(/_/g, " ")}
                  </Badge>
                </div>

                {sub.reviews && sub.reviews.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-[#E5E7EB] pt-3">
                    {sub.reviews.map((rev) => (
                      <div key={rev.id} className="text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#171717]">
                            Mentor Score: {rev.total_score}/100
                          </span>
                          <span className="text-xs text-[#666666]">
                            {formatDate(rev.reviewed_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#374151]">
                          {rev.feedback}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
