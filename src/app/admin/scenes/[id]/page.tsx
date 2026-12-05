import { notFound } from "next/navigation";
import { deleteSceneStepAction, saveSceneAction, saveSceneStepAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { TargetFields } from "@/components/state-editor";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { MODE_LABEL, SCENE_MODES, describeState } from "@/lib/devices";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function SceneEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  await requirePermission("scenes.manage");
  const scene = await prisma.scene.findUnique({
    where: { id },
    include: { actions: { include: { device: true }, orderBy: { device: { name: "asc" } } } },
  });
  if (!scene) notFound();
  const [homes, devices] = await Promise.all([
    prisma.home.findMany({ orderBy: { name: "asc" } }),
    prisma.device.findMany({ where: { homeId: scene.homeId }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Scene" title={scene.name} lede="Only the fields that match the chosen device kind are stored. A second save for the same device replaces the target." />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveSceneAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <input type="hidden" name="id" value={scene.id} />
        <SelectField label="Household" name="homeId" defaultValue={scene.homeId}>
          {homes.map((home) => (
            <option key={home.id} value={home.id}>
              {home.name}
            </option>
          ))}
        </SelectField>
        <Field label="Name" name="name" required defaultValue={scene.name} />
        <SelectField label="Mode" name="mode" defaultValue={scene.mode}>
          {SCENE_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {MODE_LABEL[mode]}
            </option>
          ))}
        </SelectField>
        <TextArea label="Description" name="description" defaultValue={scene.description} rows={4} />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Save scene</SubmitButton>
        </div>
      </form>
      <form action={saveSceneStepAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <input type="hidden" name="sceneId" value={scene.id} />
        <SelectField label="Device" name="deviceId" required defaultValue={devices[0]?.id}>
          {devices.map((device) => (
            <option key={device.id} value={device.id}>
              {device.name} ({device.kind})
            </option>
          ))}
        </SelectField>
        <TargetFields prefix={`new-${scene.id}`} />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Save target</SubmitButton>
        </div>
      </form>
      <ul className="space-y-3">
        {scene.actions.map((action) => (
          <li key={action.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p className="font-semibold">
                {action.device.name} · {action.device.kind}
              </p>
              <p className="text-muted">{describeState(action.device.kind, action.target)}</p>
            </div>
            <DeleteForm action={deleteSceneStepAction} id={action.id} label="Remove step" />
          </li>
        ))}
      </ul>
    </div>
  );
}
