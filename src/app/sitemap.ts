import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";
import { getPublishedServices } from "@/services/public-catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = brandConfig.domain.replace(/\/$/, "");
  const services = await getPublishedServices();

  const staticRoutes = [
    "",
    "/about",
    "/services",
    "/projects",
    "/contact",
    "/blog",
    "/privacy-policy",
    "/terms-and-conditions",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));

  const serviceRoutes = services.map((s) => ({
    url: `${base}/services/${s.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...serviceRoutes];
}
