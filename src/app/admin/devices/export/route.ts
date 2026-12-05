import { csvRow } from "@/lib/csv";
import { describeState } from "@/lib/devices";
import { requireStaff } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await requireStaff();
  const devices = await prisma.device.findMany({
    include: { home: true, room: true },
    orderBy: { name: "asc" },
  });
  const lines = [
    csvRow(["home", "room", "name", "kind", "reading", "state"]),
    ...devices.map((device) =>
      csvRow([device.home.name, device.room.name, device.name, device.kind, describeState(device.kind, device.state), device.state]),
    ),
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="devices.csv"',
    },
  });
}
