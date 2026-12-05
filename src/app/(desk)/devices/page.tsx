import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, PageIntro } from "@/components/ui";
import { describeState, isDeviceKind } from "@/lib/devices";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Devices" };

export default async function DevicesPage() {
  const user = await requireUser();
  if (!user.homeId) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <EmptyState title="No household" body="Devices appear after a manager links this account to a home." />
      </div>
    );
  }
  const devices = await prisma.device.findMany({
    where: { homeId: user.homeId },
    include: { room: true },
    orderBy: [{ room: { name: "asc" } }, { name: "asc" }],
  });
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <PageIntro eyebrow="Devices" title="Current state, stored here." lede="A completed scene overwrites these fields. A blocked scene does not." />
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Device</th>
              <th className="px-4 py-3 font-medium">Kind</th>
              <th className="px-4 py-3 font-medium">Room</th>
              <th className="px-4 py-3 font-medium">State</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((device) => (
              <tr key={device.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/devices/${device.id}`} className="font-semibold underline underline-offset-4">
                    {device.name}
                  </Link>
                </td>
                <td className="px-4 py-3">{isDeviceKind(device.kind) ? <Badge value={device.kind} /> : device.kind}</td>
                <td className="px-4 py-3">{device.room.name}</td>
                <td className="px-4 py-3">{describeState(device.kind, device.state)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
