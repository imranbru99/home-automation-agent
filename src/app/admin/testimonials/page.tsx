import { deleteTestimonialAction, saveTestimonialAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("content.manage");
  const rows = await prisma.testimonial.findMany({ orderBy: { author: "asc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Testimonials" title="Quotes on the home page" lede="Keep them specific to a house and a rule. Rating is 1 to 5." />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveTestimonialAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Author" name="author" required />
        <Field label="Role" name="role" />
        <Field label="Company" name="company" />
        <Field label="Rating" name="rating" type="number" min={1} max={5} defaultValue="5" required />
        <TextArea label="Quote" name="quote" required rows={4} />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Add quote</SubmitButton>
        </div>
      </form>
      <ul className="space-y-4">
        {rows.map((row) => (
          <li key={row.id} className="panel space-y-3 p-4">
            <form action={saveTestimonialAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={row.id} />
              <Field label="Author" name="author" id={`${row.id}-author`} required defaultValue={row.author} />
              <Field label="Role" name="role" id={`${row.id}-role`} defaultValue={row.role} />
              <Field label="Company" name="company" id={`${row.id}-company`} defaultValue={row.company} />
              <Field label="Rating" name="rating" id={`${row.id}-rating`} type="number" min={1} max={5} required defaultValue={String(row.rating)} />
              <TextArea label="Quote" name="quote" id={`${row.id}-quote`} required defaultValue={row.quote} rows={4} />
              <div className="md:col-span-2">
                <SubmitButton className={buttonClass}>Save quote</SubmitButton>
              </div>
            </form>
            <DeleteForm action={deleteTestimonialAction} id={row.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
