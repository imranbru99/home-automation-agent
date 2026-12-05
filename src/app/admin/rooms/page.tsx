import { deleteRoomAction, saveRoomAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function RoomsAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("rooms.manage");
  const [rooms, homes] = await Promise.all([
    prisma.room.findMany({ include: { home: true, _count: { select: { devices: true } } }, orderBy: { name: "asc" } }),
    prisma.home.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Rooms" title="Floors and names" lede="A room with devices cannot be deleted. Move or delete those devices first." />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveRoomAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <SelectField label="Household" name="homeId" required defaultValue={homes[0]?.id}>
          {homes.map((home) => (
            <option key={home.id} value={home.id}>
              {home.name}
            </option>
          ))}
        </SelectField>
        <Field label="Name" name="name" required />
        <Field label="Floor" name="floor" defaultValue="Main" />
        <TextArea label="Notes" name="notes" rows={3} />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Create room</SubmitButton>
        </div>
      </form>
      <ul className="space-y-4">
        {rooms.map((room) => (
          <li key={room.id} className="panel space-y-3 p-4">
            <p className="text-sm text-muted">
              {room.home.name} · {room._count.devices} devices
            </p>
            <form action={saveRoomAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={room.id} />
              <SelectField label="Household" name="homeId" id={`${room.id}-home`} defaultValue={room.homeId}>
                {homes.map((home) => (
                  <option key={home.id} value={home.id}>
                    {home.name}
                  </option>
                ))}
              </SelectField>
              <Field label="Name" name="name" id={`${room.id}-name`} required defaultValue={room.name} />
              <Field label="Floor" name="floor" id={`${room.id}-floor`} defaultValue={room.floor} />
              <TextArea label="Notes" name="notes" id={`${room.id}-notes`} defaultValue={room.notes} rows={3} />
              <div className="md:col-span-2">
                <SubmitButton className={buttonClass}>Save room</SubmitButton>
              </div>
            </form>
            <DeleteForm action={deleteRoomAction} id={room.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
