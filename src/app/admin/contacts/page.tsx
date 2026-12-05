import { deleteContactAction, updateContactAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, PageIntro, SelectField } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("content.manage");
  const rows = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Contact" title="Inbox" lede="Messages from the public form. Status is new, read, or archived." />
      <Banner notice={query.notice} error={query.error} />
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="panel space-y-2 p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={row.status} />
              <span className="font-semibold">{row.subject}</span>
              <span className="text-muted">{formatWhen(row.createdAt)}</span>
            </div>
            <p>
              {row.name} · {row.email}
            </p>
            <p className="leading-relaxed">{row.message}</p>
            <form action={updateContactAction} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={row.id} />
              <SelectField label="Status" name="status" id={`${row.id}-status`} defaultValue={row.status}>
                <option value="new">new</option>
                <option value="read">read</option>
                <option value="archived">archived</option>
              </SelectField>
              <SubmitButton className={buttonClass}>Update</SubmitButton>
            </form>
            <DeleteForm action={deleteContactAction} id={row.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
