import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Runs" };

export default async function RunsPage() {
  const user = await requireUser();
  if (!user.homeId) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <EmptyState title="No household" body="Run history appears after a manager links this account to a home." />
      </div>
    );
  }
  const runs = await prisma.sceneRun.findMany({
    where: { homeId: user.homeId },
    include: { scene: true, user: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <PageIntro eyebrow="Runs" title="What the coordinator decided." lede="Completed means device state changed. Blocked means it did not." />
      <ul className="space-y-3">
        {runs.map((run) => (
          <li key={run.id} className="panel p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={run.status} />
              <Link href={`/scenes/${run.sceneId}`} className="font-semibold">
                {run.scene.name}
              </Link>
              <span className="text-muted">{formatWhen(run.createdAt)}</span>
              <span className="text-muted">{run.user?.name ?? "Former resident"}</span>
            </div>
            <p className="mt-2 leading-relaxed">{run.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
