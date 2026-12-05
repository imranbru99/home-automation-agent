import { deleteRuleAction, saveRuleAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, CheckboxField, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { COORDINATOR_RULES } from "@/lib/coordinator";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function RulesAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("rules.manage");
  const [rules, homes] = await Promise.all([
    prisma.houseRule.findMany({ include: { home: true }, orderBy: { code: "asc" } }),
    prisma.home.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Rules"
        title="House rules"
        lede={`Implemented checks: ${COORDINATOR_RULES.join(", ")}. An active code without a check is recorded as ignored and does not block.`}
      />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveRuleAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <SelectField label="Household" name="homeId" required defaultValue={homes[0]?.id}>
          {homes.map((home) => (
            <option key={home.id} value={home.id}>
              {home.name}
            </option>
          ))}
        </SelectField>
        <Field label="Code" name="code" required hint="STAY_HOME_LOCK or COMFORT_BAND" />
        <TextArea label="Description" name="description" required rows={3} />
        <CheckboxField label="Active" name="active" defaultChecked />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Create rule</SubmitButton>
        </div>
      </form>
      <ul className="space-y-4">
        {rules.map((rule) => (
          <li key={rule.id} className="panel space-y-3 p-4">
            <p className="text-sm text-muted">{rule.home.name}</p>
            <form action={saveRuleAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={rule.id} />
              <SelectField label="Household" name="homeId" id={`${rule.id}-home`} defaultValue={rule.homeId}>
                {homes.map((home) => (
                  <option key={home.id} value={home.id}>
                    {home.name}
                  </option>
                ))}
              </SelectField>
              <Field label="Code" name="code" id={`${rule.id}-code`} required defaultValue={rule.code} />
              <TextArea label="Description" name="description" id={`${rule.id}-desc`} required defaultValue={rule.description} rows={3} />
              <CheckboxField label="Active" name="active" id={`${rule.id}-active`} defaultChecked={rule.active} />
              <div className="md:col-span-2">
                <SubmitButton className={buttonClass}>Save rule</SubmitButton>
              </div>
            </form>
            <DeleteForm action={deleteRuleAction} id={rule.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
