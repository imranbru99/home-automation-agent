import type { Metadata } from "next";
import Link from "next/link";
import { queueScene } from "@/app/actions/household";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, EmptyState, PageIntro } from "@/components/ui";
import { isSceneMode } from "@/lib/devices";
import { can, requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Scenes" };

export default async function ScenesPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  if (!user.homeId) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <EmptyState title="No household" body="Scenes appear after a manager links this account to a home." />
      </div>
    );
  }
  const scenes = await prisma.scene.findMany({
    where: { homeId: user.homeId },
    include: { _count: { select: { actions: true, runs: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <PageIntro
        eyebrow="Scenes"
        title="Queue a run. The worker decides."
        lede="Queuing does not change devices. npm run jobs or Admin → Jobs applies or blocks the scene."
      />
      <Banner notice={query.notice} error={query.error} />
      <ul className="space-y-3">
        {scenes.map((scene) => (
          <li key={scene.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/scenes/${scene.id}`} className="font-serif text-2xl">
                  {scene.name}
                </Link>
                {isSceneMode(scene.mode) ? <Badge value={scene.mode} /> : null}
              </div>
              <p className="mt-1 text-sm text-muted">
                {scene._count.actions} steps · {scene._count.runs} recorded runs
              </p>
            </div>
            {can(user, "scenes.run") ? (
              <form action={queueScene}>
                <input type="hidden" name="sceneId" value={scene.id} />
                <input type="hidden" name="return" value="/scenes" />
                <SubmitButton className={buttonClass} pendingLabel="Queuing">
                  Queue
                </SubmitButton>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
