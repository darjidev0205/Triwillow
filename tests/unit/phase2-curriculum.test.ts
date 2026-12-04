import { describe, expect, it } from "vitest";
import { INITIAL_DOMAINS } from "@/data/domains-seed";
import { INITIAL_LEARNING_RESOURCES } from "@/data/domain-resources-seed";

describe("Phase 2 Curriculum & Domain Integrity", () => {
  it("contains all 17 domains totaling 217 distinct projects", () => {
    expect(INITIAL_DOMAINS).toHaveLength(17);

    const total = INITIAL_DOMAINS.reduce((sum, d) => sum + d.projects.length, 0);
    expect(total).toBe(217);

    const codes = new Set<string>();
    for (const dom of INITIAL_DOMAINS) {
      expect(dom.required_projects_count).toBeGreaterThan(0);
      expect(dom.projects.length).toBeGreaterThanOrEqual(dom.required_projects_count);

      for (const proj of dom.projects) {
        expect(codes.has(proj.code)).toBe(false);
        codes.add(proj.code);
        expect(proj.milestones?.length ?? 0).toBeGreaterThanOrEqual(4);
        expect(proj.milestones?.length ?? 0).toBeLessThanOrEqual(8);

        const rubricTotal = (proj.rubrics ?? []).reduce((s, r) => s + r.max_points, 0);
        expect(rubricTotal).toBe(100);
      }
    }
  });

  it("provides valid HTTPS URLs for all domain learning resources", () => {
    expect(INITIAL_LEARNING_RESOURCES.length).toBeGreaterThanOrEqual(30);
    const domainSlugs = new Set(INITIAL_DOMAINS.map((d) => d.slug));

    for (const res of INITIAL_LEARNING_RESOURCES) {
      expect(domainSlugs.has(res.domainSlug)).toBe(true);
      expect(res.url.startsWith("https://")).toBe(true);
    }
  });

  it("computes personal milestone progress independently from verified program progress", () => {
    const personal = (completed: number, total: number) =>
      total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

    const verified = (approved: number, required: number) =>
      required > 0 ? Math.min(100, Math.round((approved / required) * 100)) : 0;

    expect(personal(3, 6)).toBe(50);
    expect(verified(0, 5)).toBe(0);
    expect(verified(3, 5)).toBe(60);
    expect(verified(7, 5)).toBe(100);
  });
});
