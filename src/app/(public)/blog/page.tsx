import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getPublishedBlogPosts } from "@/services/public-catalog";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog & Insights",
  description: "Engineering guides, automation insights, and learning notes.",
};

export const revalidate = 120;

export default async function BlogPage() {
  const posts = await getPublishedBlogPosts();

  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Badge variant="green">Editorial</Badge>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-[#171717]">
          Engineering & Learning Notes
        </h1>

        <div className="mt-10">
          {posts.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No published articles yet"
              description="Articles published by our Content Managers through the Admin CMS will appear here."
            />
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="block rounded-2xl border border-[#E5E7EB] bg-[#F8F9FA] p-6 transition hover:bg-white hover:border-[#171717]/25"
                >
                  <div className="flex items-center justify-between text-xs text-[#666666]">
                    <span className="font-semibold text-[#4285F4]">{post.category}</span>
                    <span>{formatDate(post.published_at)}</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#171717]">
                    {post.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#666666]">{post.excerpt}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
