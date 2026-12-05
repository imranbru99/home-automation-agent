import type { Metadata } from "next";
import { Badge, EmptyState, PageIntro } from "@/components/ui";
import { COORDINATOR_RULES } from "@/lib/coordinator";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Rules" };

export default async function RulesPage() {
  const user = await requireUser();
  if (!user.homeId) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <EmptyState title="No household" body="House rules appear after a manager links this account to a home." />
      </div>
    );
  }
  const rules = await prisma.houseRule.findMany({ where: { homeId: user.homeId }, orderBy: { code: "asc" } });
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <PageIntro
        eyebrow="Rules"
        title="Active checks for this house."
        lede={`The worker understands ${COORDINATOR_RULES.join(" and ")}. Other active codes are named in the note and do not block a run.`}
      />
      <ul className="space-y-3">
        {rules.map((rule) => (
          <li key={rule.id} className="panel p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-sm font-semibold">{rule.code}</h2>
              <Badge value={rule.active ? "active" : "inactive"} />
              {(COORDINATOR_RULES as readonly string[]).includes(rule.code) ? <Badge value="checked" /> : <Badge value="ignored" />}
            </div>
            <p className="mt-2 text-sm leading-relaxed">{rule.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
