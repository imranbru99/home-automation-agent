import { saveSettingAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/submit-button";
import { Banner, CheckboxField, Field, PageIntro, SelectField } from "@/components/ui";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function SettingsAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("settings.manage");
  const [settings, homes] = await Promise.all([
    prisma.setting.findMany(),
    prisma.home.findMany({ orderBy: { name: "asc" } }),
  ]);
  const map = Object.fromEntries(settings.map((row) => [row.key, row.value]));
  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Settings"
        title="Feature flag and public copy"
        lede="coordinatorEnabled is the switch the SCENE_RUN worker reads. False writes targets and skips STAY_HOME_LOCK and COMFORT_BAND."
      />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveSettingAction} className="panel space-y-4 p-4">
        <CheckboxField label="Coordinator enabled" name="coordinatorEnabled" defaultChecked={map.coordinatorEnabled !== "false"} />
        <Field label="Public name" name="publicName" defaultValue={map.publicName ?? "Latchwell"} />
        <Field label="Support email" name="supportEmail" type="email" defaultValue={map.supportEmail ?? "desk@latchwell.test"} />
        <SelectField label="Default household for new residents" name="defaultHomeId" defaultValue={map.defaultHomeId ?? homes[0]?.id}>
          {homes.map((home) => (
            <option key={home.id} value={home.id}>
              {home.name}
            </option>
          ))}
        </SelectField>
        <SubmitButton className={buttonClass}>Save settings</SubmitButton>
      </form>
    </div>
  );
}
