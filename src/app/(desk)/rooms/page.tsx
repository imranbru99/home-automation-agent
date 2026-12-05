import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageIntro } from "@/components/ui";
import { countLabel } from "@/lib/format";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Rooms" };

export default async function RoomsPage() {
  const user = await requireUser();
  if (!user.homeId) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <EmptyState title="No household" body="Rooms appear after a manager links this account to a home." />
      </div>
    );
  }
  const rooms = await prisma.room.findMany({
    where: { homeId: user.homeId },
    include: { _count: { select: { devices: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <PageIntro eyebrow="Rooms" title="Where the devices live." lede="Managers edit rooms from the admin desk. Residents read the plan." />
      <ul className="grid gap-3 md:grid-cols-2">
        {rooms.map((room) => (
          <li key={room.id} className="panel p-5">
            <h2 className="font-serif text-2xl">
              <Link href={`/rooms/${room.id}`}>{room.name}</Link>
            </h2>
            <p className="mt-1 text-sm text-muted">
              {room.floor} · {countLabel(room._count.devices, "device")}
            </p>
            {room.notes ? <p className="mt-3 text-sm leading-relaxed">{room.notes}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
