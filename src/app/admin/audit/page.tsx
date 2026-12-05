import { PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ entity?: string }> }) {
  const query = await searchParams;
  await requirePermission("audit.read");
  const entity = query.entity?.trim() ?? "";
  const rows = await prisma.auditLog.findMany({
    where: entity ? { entity } : undefined,
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  const entities = await prisma.auditLog.findMany({ distinct: ["entity"], select: { entity: true }, orderBy: { entity: "asc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Audit" title="Who changed the house" lede="Rows are append-only. Filter by entity. Deletes of users and scenes leave a line here even when the subject row is gone." />
      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm">
          Entity
          <select name="entity" defaultValue={entity} className="mt-1 block rounded-sm border border-line bg-background px-3 py-2">
            <option value="">All</option>
            {entities.map((row) => (
              <option key={row.entity} value={row.entity}>
                {row.entity}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-sm border border-line bg-surface px-4 py-2 text-sm font-semibold">
          Filter
        </button>
      </form>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Entity</th>
              <th className="px-4 py-3 font-medium">Meta</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line align-top last:border-0">
                <td className="px-4 py-3 whitespace-nowrap">{formatWhen(row.createdAt)}</td>
                <td className="px-4 py-3">{row.user?.email ?? "system"}</td>
                <td className="px-4 py-3 font-mono text-xs">{row.action}</td>
                <td className="px-4 py-3">
                  {row.entity}
                  <span className="block font-mono text-xs text-muted">{row.entityId}</span>
                </td>
                <td className="px-4 py-3">{row.meta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
