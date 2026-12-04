"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import type { Profile } from "@/types/database";

export function StudentProfileForm({ profile }: { profile: Profile }) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      full_name: profile.full_name,
      phone: profile.phone ?? "",
      college: profile.college ?? "",
      course: profile.course ?? "",
      academic_year: profile.academic_year ?? "",
      country: profile.country ?? "",
      bio: profile.bio ?? "",
      github_url: profile.github_url ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      portfolio_url: profile.portfolio_url ?? "",
    },
  });

  const onSubmit = async (values: Record<string, string>) => {
    const res = await fetch("/api/student/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Could not update profile.");
      return;
    }
    toast.success("Profile updated successfully.");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Full Name</Label>
          <Input {...register("full_name")} />
        </div>
        <div className="space-y-1.5">
          <Label>Phone</Label>
          <Input {...register("phone")} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>College / University</Label>
          <Input {...register("college")} />
        </div>
        <div className="space-y-1.5">
          <Label>Course</Label>
          <Input {...register("course")} />
        </div>
        <div className="space-y-1.5">
          <Label>Academic Year</Label>
          <Input {...register("academic_year")} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>GitHub URL</Label>
          <Input type="url" {...register("github_url")} />
        </div>
        <div className="space-y-1.5">
          <Label>LinkedIn URL</Label>
          <Input type="url" {...register("linkedin_url")} />
        </div>
        <div className="space-y-1.5">
          <Label>Portfolio URL</Label>
          <Input type="url" {...register("portfolio_url")} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Short Bio</Label>
        <Textarea {...register("bio")} />
      </div>

      <Button type="submit" variant="primary" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}
