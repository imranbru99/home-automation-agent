import { deleteBlogAction, saveBlogAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, CheckboxField, Field, PageIntro, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function BlogAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("blog.manage");
  const posts = await prisma.blogPost.findMany({ orderBy: { publishedAt: "desc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Blog" title="House notes" lede="Blank lines split paragraphs. Start a block with ## or ### for a heading, or with dashes for a list." />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveBlogAction} className="panel grid gap-3 p-4">
        <Field label="Title" name="title" required />
        <Field label="Author" name="authorName" />
        <TextArea label="Excerpt" name="excerpt" required rows={3} />
        <TextArea label="Content" name="content" required rows={8} />
        <CheckboxField label="Published" name="published" defaultChecked />
        <SubmitButton className={buttonClass}>Create note</SubmitButton>
      </form>
      <ul className="space-y-4">
        {posts.map((post) => (
          <li key={post.id} className="panel space-y-3 p-4">
            <p className="font-mono text-xs text-muted">/{post.slug}</p>
            <form action={saveBlogAction} className="grid gap-3">
              <input type="hidden" name="id" value={post.id} />
              <Field label="Title" name="title" id={`${post.id}-title`} required defaultValue={post.title} />
              <Field label="Author" name="authorName" id={`${post.id}-author`} defaultValue={post.authorName} />
              <TextArea label="Excerpt" name="excerpt" id={`${post.id}-excerpt`} required defaultValue={post.excerpt} rows={3} />
              <TextArea label="Content" name="content" id={`${post.id}-content`} required defaultValue={post.content} rows={8} />
              <CheckboxField label="Published" name="published" id={`${post.id}-pub`} defaultChecked={post.published} />
              <SubmitButton className={buttonClass}>Save note</SubmitButton>
            </form>
            <DeleteForm action={deleteBlogAction} id={post.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
