import type { Metadata } from "next";
import Link from "next/link";
import { queueScene } from "@/app/actions/household";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, EmptyState, PageIntro } from "@/components/ui";
import { describeState, KIND_LABEL, MODE_LABEL, isDeviceKind, isSceneMode } from "@/lib/devices";
import { formatWhen } from "@/lib/format";
import { can, requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { coordinatorEnabled } from "@/lib/settings";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Desk" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  const enabled = await coordinatorEnabled();
  if (!user.homeId) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
        <PageIntro eyebrow="Desk" title={`Hello, ${user.name}.`} lede="This account is not linked to a household yet." />
        <EmptyState title="No household" body="Ask a house manager to attach your account, or register after the seed creates Maple Court." href="/contact" action="Contact the desk" />
      </div>
    );
  }
  const [home, devices, scenes, runs] = await Promise.all([
    prisma.home.findUnique({ where: { id: user.homeId } }),
    prisma.device.findMany({ where: { homeId: user.homeId }, include: { room: true }, orderBy: { name: "asc" } }),
    prisma.scene.findMany({ where: { homeId: user.homeId }, orderBy: { name: "asc" } }),
    prisma.sceneRun.findMany({
      where: { homeId: user.homeId },
      include: { scene: true, user: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <PageIntro
        eyebrow={home?.name ?? "Household"}
        title={`Hello, ${user.name}.`}
        lede={`${home?.address ?? ""} Coordinator is ${enabled ? "on" : "off"}. Device state below is what the database holds right now.`}
      />
      <Banner notice={query.notice} error={query.error} />
      <section className="grid gap-3 md:grid-cols-2">
        {scenes.map((scene) => (
          <article key={scene.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl">{scene.name}</h2>
                {isSceneMode(scene.mode) ? <Badge value={scene.mode} /> : null}
              </div>
              <p className="text-sm text-muted">{MODE_LABEL[scene.mode as "home"] ?? scene.mode}</p>
            </div>
            {can(user, "scenes.run") ? (
              <form action={queueScene}>
                <input type="hidden" name="sceneId" value={scene.id} />
                <input type="hidden" name="return" value="/dashboard" />
                <SubmitButton className={buttonClass} pendingLabel="Queuing">
                  Queue
                </SubmitButton>
              </form>
            ) : null}
          </article>
        ))}
      </section>
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-3xl">Devices</h2>
          <Link href="/devices" className={buttonSecondaryClass}>
            All devices
          </Link>
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {devices.map((device) => (
            <li key={device.id} className="panel p-4">
              <div className="flex items-center gap-2">
                <Link href={`/devices/${device.id}`} className="font-semibold">
                  {device.name}
                </Link>
                {isDeviceKind(device.kind) ? <Badge value={device.kind} /> : null}
              </div>
              <p className="mt-1 text-sm text-muted">
                {device.room.name} · {KIND_LABEL[device.kind as "light"] ?? device.kind}
              </p>
              <p className="mt-2 text-sm">{describeState(device.kind, device.state)}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-serif text-3xl">Recent decisions</h2>
        <ul className="mt-4 space-y-3">
          {runs.map((run) => (
            <li key={run.id} className="panel p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge value={run.status} />
                <span className="font-semibold">{run.scene.name}</span>
                <span className="text-muted">{formatWhen(run.createdAt)}</span>
              </div>
              <p className="mt-2 leading-relaxed">{run.note}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
