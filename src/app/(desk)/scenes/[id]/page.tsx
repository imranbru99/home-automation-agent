import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { queueScene } from "@/app/actions/household";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner } from "@/components/ui";
import { describeState, isSceneMode } from "@/lib/devices";
import { formatWhen } from "@/lib/format";
import { can, canManageHousehold, requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Scene" };

export default async function ScenePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const user = await requireUser();
  const scene = await prisma.scene.findUnique({
    where: { id },
    include: {
      actions: { include: { device: { include: { room: true } } } },
      runs: { orderBy: { createdAt: "desc" }, take: 8, include: { user: true } },
    },
  });
  if (!scene || scene.homeId !== user.homeId) notFound();
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-4xl">{scene.name}</h1>
        {isSceneMode(scene.mode) ? <Badge value={scene.mode} /> : null}
      </div>
      <p className="text-muted">{scene.description}</p>
      <Banner notice={query.notice} error={query.error} />
      <div className="flex flex-wrap gap-3">
        {can(user, "scenes.run") ? (
          <form action={queueScene}>
            <input type="hidden" name="sceneId" value={scene.id} />
            <input type="hidden" name="return" value={`/scenes/${scene.id}`} />
            <SubmitButton className={buttonClass} pendingLabel="Queuing">
              Queue this scene
            </SubmitButton>
          </form>
        ) : null}
        {canManageHousehold(user) ? (
          <Link href={`/admin/scenes/${scene.id}`} className={buttonSecondaryClass}>
            Edit in admin
          </Link>
        ) : null}
      </div>
      <section>
        <h2 className="font-serif text-2xl">Targets</h2>
        <ul className="mt-3 space-y-2">
          {scene.actions.map((action) => (
            <li key={action.id} className="panel p-4 text-sm">
              <Link href={`/devices/${action.deviceId}`} className="font-semibold">
                {action.device.name}
              </Link>
              <span className="text-muted"> · {action.device.room.name}</span>
              <p className="mt-1">{describeState(action.device.kind, action.target)}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Decisions</h2>
        <ul className="mt-3 space-y-2">
          {scene.runs.map((run) => (
            <li key={run.id} className="panel p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge value={run.status} />
                <span className="text-muted">{formatWhen(run.createdAt)}</span>
                <span className="text-muted">{run.user?.name ?? "Former resident"}</span>
              </div>
              <p className="mt-2 leading-relaxed">{run.note}</p>
            </li>
          ))}
          {scene.runs.length === 0 ? <li className="text-sm text-muted">No runs recorded yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}
