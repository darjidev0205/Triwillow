import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPublishedBlogPosts } from "@/services/public-catalog";
import { formatDate, sanitizePlainHtml } from "@/lib/utils";

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const posts = await getPublishedBlogPosts();
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <article className="bg-white py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All Articles
        </Link>
        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-[#4285F4]">
          {post.category} • {formatDate(post.published_at)}
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-[#171717] sm:text-4xl">
          {post.title}
        </h1>
        <p className="mt-3 text-base text-[#666666]">{post.excerpt}</p>
        <div
          className="prose prose-neutral mt-8 max-w-none text-sm leading-relaxed text-[#171717]"
          dangerouslySetInnerHTML={{ __html: sanitizePlainHtml(post.content) }}
        />
      </div>
    </article>
  );
}
