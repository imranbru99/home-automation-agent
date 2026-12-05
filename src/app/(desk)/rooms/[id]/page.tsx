import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";
import { describeState, isDeviceKind } from "@/lib/devices";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Room" };

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const room = await prisma.room.findUnique({
    where: { id },
    include: { devices: { orderBy: { name: "asc" } }, home: true },
  });
  if (!room || room.homeId !== user.homeId) notFound();
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{room.home.name}</p>
      <h1 className="font-serif text-4xl">{room.name}</h1>
      <p className="text-muted">
        {room.floor}
        {room.notes ? ` · ${room.notes}` : ""}
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {room.devices.map((device) => (
          <li key={device.id} className="panel p-4">
            <div className="flex items-center gap-2">
              <Link href={`/devices/${device.id}`} className="font-semibold">
                {device.name}
              </Link>
              {isDeviceKind(device.kind) ? <Badge value={device.kind} /> : null}
            </div>
            <p className="mt-2 text-sm">{describeState(device.kind, device.state)}</p>
          </li>
        ))}
      </ul>
      {room.devices.length === 0 ? <p className="text-sm text-muted">This room has no devices yet.</p> : null}
    </div>
  );
}
