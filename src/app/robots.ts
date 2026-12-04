import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  const base = brandConfig.domain.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/apply",
          "/apply/*",
          "/intern",
          "/intern/*",
          "/dashboard",
          "/dashboard/*",
          "/admin",
          "/admin/*",
          "/pay",
          "/pay/*",
          "/api/*",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
