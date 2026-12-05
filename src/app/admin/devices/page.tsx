import Link from "next/link";
import { deleteDeviceAction, saveDeviceAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { StateEditor } from "@/components/state-editor";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, SelectField } from "@/components/ui";
import { DEVICE_KINDS, KIND_LABEL } from "@/lib/devices";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export default async function DevicesAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("devices.manage");
  const [devices, homes, rooms] = await Promise.all([
    prisma.device.findMany({ include: { room: true, home: true }, orderBy: { name: "asc" } }),
    prisma.home.findMany({ orderBy: { name: "asc" } }),
    prisma.room.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Devices" title="Lights, locks, thermostats, plugs" lede="New devices start at the kind default. Edit the row to set the stored JSON. Deleting a device removes scene steps that target it." />
      <Banner notice={query.notice} error={query.error} />
      <Link href="/admin/devices/export" className={buttonSecondaryClass}>
        Download device CSV
      </Link>
      <form action={saveDeviceAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <SelectField label="Household" name="homeId" required defaultValue={homes[0]?.id}>
          {homes.map((home) => (
            <option key={home.id} value={home.id}>
              {home.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Room" name="roomId" required defaultValue={rooms[0]?.id}>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </SelectField>
        <Field label="Name" name="name" required />
        <SelectField label="Kind" name="kind" required defaultValue="light">
          {DEVICE_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {KIND_LABEL[kind]}
            </option>
          ))}
        </SelectField>
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Create device</SubmitButton>
        </div>
      </form>
      <ul className="space-y-4">
        {devices.map((device) => (
          <li key={device.id} className="panel space-y-3 p-4">
            <p className="text-sm text-muted">
              {device.home.name} · {device.room.name}
            </p>
            <form action={saveDeviceAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={device.id} />
              <SelectField label="Household" name="homeId" id={`${device.id}-home`} defaultValue={device.homeId}>
                {homes.map((home) => (
                  <option key={home.id} value={home.id}>
                    {home.name}
                  </option>
                ))}
              </SelectField>
              <SelectField label="Room" name="roomId" id={`${device.id}-room`} defaultValue={device.roomId}>
                {rooms
                  .filter((room) => room.homeId === device.homeId)
                  .map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
              </SelectField>
              <Field label="Name" name="name" id={`${device.id}-name`} required defaultValue={device.name} />
              <SelectField label="Kind" name="kind" id={`${device.id}-kind`} defaultValue={device.kind}>
                {DEVICE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {KIND_LABEL[kind]}
                  </option>
                ))}
              </SelectField>
              <StateEditor kind={device.kind} stateJson={device.state} prefix={device.id} />
              <div className="md:col-span-2">
                <SubmitButton className={buttonClass}>Save device</SubmitButton>
              </div>
            </form>
            <DeleteForm action={deleteDeviceAction} id={device.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
