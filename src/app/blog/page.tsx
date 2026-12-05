import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notes", description: "How Latchwell blocks an away unlock and records a sleep scene." };

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" } });
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro eyebrow="Notes" title="From the Maple Court desk." lede="Short explanations of the coordinator, written for the people who live with the rules." />
      <div className="mt-8 space-y-4">
        {posts.map((post) => (
          <article key={post.id} className="panel p-5">
            <p className="text-xs uppercase tracking-wide text-muted">{formatWhen(post.publishedAt)} · {post.authorName}</p>
            <h2 className="mt-2 font-serif text-3xl">
              <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{post.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
