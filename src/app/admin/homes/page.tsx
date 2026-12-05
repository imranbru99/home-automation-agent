import { deleteHomeAction, saveHomeAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { canEditRoles, requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function HomesAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const actor = await requirePermission("homes.manage");
  const homes = await prisma.home.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { residents: true, rooms: true, devices: true } } },
  });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Homes" title="Households" lede="Deleting a household removes its rooms, devices, scenes, rules, and runs. Only an admin sees that button. Residents are unlinked, not deleted." />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveHomeAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Address" name="address" required />
        <Field label="Timezone" name="timezone" defaultValue="America/New_York" />
        <TextArea label="Notes" name="notes" rows={3} />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Create household</SubmitButton>
        </div>
      </form>
      <ul className="space-y-4">
        {homes.map((home) => (
          <li key={home.id} className="panel space-y-3 p-4">
            <p className="text-sm text-muted">
              {home._count.residents} residents · {home._count.rooms} rooms · {home._count.devices} devices
            </p>
            <form action={saveHomeAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={home.id} />
              <Field label="Name" name="name" id={`${home.id}-name`} required defaultValue={home.name} />
              <Field label="Address" name="address" id={`${home.id}-address`} required defaultValue={home.address} />
              <Field label="Timezone" name="timezone" id={`${home.id}-tz`} defaultValue={home.timezone} />
              <TextArea label="Notes" name="notes" id={`${home.id}-notes`} defaultValue={home.notes} rows={3} />
              <div className="md:col-span-2">
                <SubmitButton className={buttonClass}>Save household</SubmitButton>
              </div>
            </form>
            {canEditRoles(actor) ? <DeleteForm action={deleteHomeAction} id={home.id} label="Delete household" /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
