import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";
import { describeState, isDeviceKind, prettyJson } from "@/lib/devices";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Device" };

export default async function DevicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const device = await prisma.device.findUnique({
    where: { id },
    include: { room: true, home: true, actions: { include: { scene: true } } },
  });
  if (!device || device.homeId !== user.homeId) notFound();
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
        <Link href={`/rooms/${device.roomId}`}>{device.room.name}</Link>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-4xl">{device.name}</h1>
        {isDeviceKind(device.kind) ? <Badge value={device.kind} /> : null}
      </div>
      <p className="text-lg">{describeState(device.kind, device.state)}</p>
      <pre className="panel overflow-x-auto p-4 font-mono text-xs">{prettyJson(device.state)}</pre>
      <section>
        <h2 className="font-serif text-2xl">Used by scenes</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {device.actions.map((action) => (
            <li key={action.id}>
              <Link href={`/scenes/${action.sceneId}`} className="font-semibold underline underline-offset-4">
                {action.scene.name}
              </Link>
              <span className="text-muted"> · target {describeState(device.kind, action.target)}</span>
            </li>
          ))}
          {device.actions.length === 0 ? <li className="text-muted">No scene targets this device yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}
