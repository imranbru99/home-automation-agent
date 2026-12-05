import type { Metadata } from "next";
import Link from "next/link";
import { BarChart } from "@/components/bar-chart";
import { Badge, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { coordinatorEnabled } from "@/lib/settings";
import { buttonSecondaryClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminHomePage() {
  const enabled = await coordinatorEnabled();
  const [runs, devices, scenes, jobs, recent] = await Promise.all([
    prisma.sceneRun.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.device.groupBy({ by: ["kind"], _count: { _all: true } }),
    prisma.scene.groupBy({ by: ["mode"], _count: { _all: true } }),
    prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.sceneRun.findMany({
      include: { scene: true, home: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Overview"
        title="Household coordinator"
        lede={`coordinatorEnabled is ${enabled ? "true" : "false"}. Charts count rows in SQLite. They do not call a device.`}
      />
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/runs/export" className={buttonSecondaryClass}>
          Download run CSV
        </Link>
        <Link href="/admin/devices/export" className={buttonSecondaryClass}>
          Download device CSV
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart title="Runs by status" items={runs.map((row) => ({ label: row.status, value: row._count._all }))} />
        <BarChart title="Devices by kind" items={devices.map((row) => ({ label: row.kind, value: row._count._all }))} />
        <BarChart title="Scenes by mode" items={scenes.map((row) => ({ label: row.mode, value: row._count._all }))} />
        <BarChart title="Jobs by status" items={jobs.map((row) => ({ label: row.status, value: row._count._all }))} />
      </div>
      <section className="panel overflow-x-auto">
        <h2 className="px-4 pt-4 font-serif text-2xl">Latest decisions</h2>
        <table className="mt-2 w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">When</th>
              <th className="px-4 py-2 font-medium">Home</th>
              <th className="px-4 py-2 font-medium">Scene</th>
              <th className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((run) => (
              <tr key={run.id} className="border-b border-line last:border-0">
                <td className="px-4 py-2">{formatWhen(run.createdAt)}</td>
                <td className="px-4 py-2">{run.home.name}</td>
                <td className="px-4 py-2">{run.scene.name}</td>
                <td className="px-4 py-2">
                  <Badge value={run.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
