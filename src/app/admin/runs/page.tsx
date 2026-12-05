import Link from "next/link";
import { Badge, Banner, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireStaff } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonSecondaryClass } from "@/lib/styles";

export default async function RunsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string; status?: string }>;
}) {
  const query = await searchParams;
  await requireStaff();
  const status = query.status === "completed" || query.status === "blocked" ? query.status : undefined;
  const runs = await prisma.sceneRun.findMany({
    where: status ? { status } : undefined,
    include: { scene: true, home: true, user: true },
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Runs" title="Coordinator decisions" lede="Filter the stored outcomes. CSV includes the note, with spreadsheet formulas neutralized." />
      <Banner notice={query.notice} error={query.error} />
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/runs" className={buttonSecondaryClass}>
          All
        </Link>
        <Link href="/admin/runs?status=completed" className={buttonSecondaryClass}>
          Completed
        </Link>
        <Link href="/admin/runs?status=blocked" className={buttonSecondaryClass}>
          Blocked
        </Link>
        <Link href="/admin/runs/export" className={buttonSecondaryClass}>
          Download CSV
        </Link>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Home</th>
              <th className="px-4 py-3 font-medium">Scene</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Note</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id} className="border-b border-line align-top last:border-0">
                <td className="px-4 py-3 whitespace-nowrap">{formatWhen(run.createdAt)}</td>
                <td className="px-4 py-3">{run.home.name}</td>
                <td className="px-4 py-3">{run.scene.name}</td>
                <td className="px-4 py-3">
                  <Badge value={run.status} />
                </td>
                <td className="px-4 py-3">{run.user?.email ?? "—"}</td>
                <td className="px-4 py-3">{run.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
