"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";
import type { PublicProgramCard } from "@/services/public-catalog";

export function ExploreDomainsClient({
  programs,
  preselectedSlug,
  enrolledProgramIds,
}: {
  programs: PublicProgramCard[];
  preselectedSlug?: string;
  enrolledProgramIds: string[];
}) {
  const router = useRouter();
  const [selectedProgram, setSelectedProgram] = React.useState<PublicProgramCard | null>(
    () => programs.find((p) => p.slug === preselectedSlug) ?? null
  );
  const [motivation, setMotivation] = React.useState("");
  const [experienceLevel, setExperienceLevel] = React.useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [portfolioLink, setPortfolioLink] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgram) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/student/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          program_id: selectedProgram.id,
          motivation,
          experience_level: experienceLevel,
          portfolio_link: portfolioLink,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not submit application.");
        return;
      }

      toast.success(
        data.enrollment
          ? `Approved & enrolled in ${selectedProgram.title}!`
          : `Application submitted for ${selectedProgram.title}!`
      );
      setSelectedProgram(null);
      setMotivation("");
      router.push(data.enrollment ? "/dashboard/projects" : "/dashboard/programs");
      router.refresh();
    } catch {
      toast.error("Network error submitting application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {selectedProgram && (
        <form
          onSubmit={handleApply}
          className="rounded-2xl border border-[#4285F4]/30 bg-white p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Badge variant="blue">Application Form</Badge>
              <h2 className="mt-2 font-display text-xl font-bold text-[#171717]">
                Apply for {selectedProgram.title}
              </h2>
              <p className="mt-1 text-xs text-[#666666]">
                Duration: {selectedProgram.duration_days} days • Required:{" "}
                {selectedProgram.required_projects_count} approved projects
              </p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedProgram(null)}>
              Cancel
            </Button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exp">Current Experience Level *</Label>
              <select
                id="exp"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as "beginner" | "intermediate" | "advanced")}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="portfolio">GitHub / Portfolio Link (optional)</Label>
              <Input
                id="portfolio"
                type="url"
                placeholder="https://github.com/username"
                value={portfolioLink}
                onChange={(e) => setPortfolioLink(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <Label htmlFor="motivation">Learning Goals & Motivation *</Label>
            <Textarea
              id="motivation"
              required
              minLength={20}
              placeholder="Explain what you want to build and learn in this domain..."
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
            />
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                </>
              ) : (
                "Submit Application"
              )}
            </Button>
          </div>
        </form>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {programs.map((prog) => {
          const isEnrolled = enrolledProgramIds.includes(prog.id);
          return (
            <div
              key={prog.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Badge variant={isEnrolled ? "green" : "neutral"}>
                    {isEnrolled ? "Active Enrollment" : prog.difficulty}
                  </Badge>
                  <span className="text-xs font-medium text-[#666666]">
                    {prog.duration_days} Days
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-[#171717]">
                  {prog.domain.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#666666]">{prog.summary}</p>
                <p className="mt-3 text-xs font-semibold text-[#171717]">
                  {prog.required_projects_count} required / {prog.published_projects_count} available
                  projects
                </p>
              </div>

              <div className="mt-5">
                <Button
                  variant={isEnrolled ? "outline" : "primary"}
                  size="sm"
                  className="w-full"
                  disabled={isEnrolled || !prog.application_open}
                  onClick={() => setSelectedProgram(prog)}
                >
                  {isEnrolled
                    ? "Already Enrolled"
                    : prog.application_open
                      ? "Apply Now"
                      : "Applications Closed"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
