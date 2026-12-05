import Link from "next/link";
import { deleteSceneAction, saveSceneAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, PageIntro, SelectField, TextArea, Field } from "@/components/ui";
import { MODE_LABEL, SCENE_MODES, isSceneMode } from "@/lib/devices";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function ScenesAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("scenes.manage");
  const [scenes, homes] = await Promise.all([
    prisma.scene.findMany({ include: { home: true, _count: { select: { actions: true, runs: true } } }, orderBy: { name: "asc" } }),
    prisma.home.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Scenes" title="Named target lists" lede="Open a scene to attach device targets. Deleting a scene also deletes its steps and run rows. The audit log keeps the earlier decision notes." />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveSceneAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <SelectField label="Household" name="homeId" required defaultValue={homes[0]?.id}>
          {homes.map((home) => (
            <option key={home.id} value={home.id}>
              {home.name}
            </option>
          ))}
        </SelectField>
        <Field label="Name" name="name" required />
        <SelectField label="Mode" name="mode" required defaultValue="home">
          {SCENE_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {MODE_LABEL[mode]}
            </option>
          ))}
        </SelectField>
        <TextArea label="Description" name="description" rows={3} />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Create scene</SubmitButton>
        </div>
      </form>
      <ul className="space-y-3">
        {scenes.map((scene) => (
          <li key={scene.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/admin/scenes/${scene.id}`} className="font-semibold underline underline-offset-4">
                  {scene.name}
                </Link>
                {isSceneMode(scene.mode) ? <Badge value={scene.mode} /> : null}
              </div>
              <p className="text-sm text-muted">
                {scene.home.name} · {scene._count.actions} steps · {scene._count.runs} runs
              </p>
            </div>
            <DeleteForm action={deleteSceneAction} id={scene.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
