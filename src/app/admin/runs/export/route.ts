import { csvRow } from "@/lib/csv";
import { requireStaff } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await requireStaff();
  const runs = await prisma.sceneRun.findMany({
    include: { scene: true, home: true, user: true },
    orderBy: { createdAt: "desc" },
  });
  const lines = [
    csvRow(["createdAt", "home", "scene", "mode", "status", "actor", "note"]),
    ...runs.map((run) =>
      csvRow([
        run.createdAt.toISOString(),
        run.home.name,
        run.scene.name,
        run.scene.mode,
        run.status,
        run.user?.email ?? "",
        run.note,
      ]),
    ),
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="scene-runs.csv"',
    },
  });
}
