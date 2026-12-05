import { deletePricingAction, savePricingAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, CheckboxField, Field, PageIntro, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("content.manage");
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Pricing" title="Catalog plans" lede="One feature per line. The public page does not charge a card." />
      <Banner notice={query.notice} error={query.error} />
      <form action={savePricingAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Price per month" name="priceMonthly" type="number" min={0} defaultValue="0" required />
        <Field label="Sort order" name="sortOrder" type="number" defaultValue="0" />
        <CheckboxField label="Highlight" name="highlighted" />
        <TextArea label="Description" name="description" required rows={3} />
        <TextArea label="Features" name="features" rows={4} hint="One feature per line" />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Add plan</SubmitButton>
        </div>
      </form>
      <ul className="space-y-4">
        {plans.map((plan) => (
          <li key={plan.id} className="panel space-y-3 p-4">
            <form action={savePricingAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={plan.id} />
              <Field label="Name" name="name" id={`${plan.id}-name`} required defaultValue={plan.name} />
              <Field label="Price per month" name="priceMonthly" id={`${plan.id}-price`} type="number" min={0} required defaultValue={String(plan.priceMonthly)} />
              <Field label="Sort order" name="sortOrder" id={`${plan.id}-sort`} type="number" defaultValue={String(plan.sortOrder)} />
              <CheckboxField label="Highlight" name="highlighted" id={`${plan.id}-hi`} defaultChecked={plan.highlighted} />
              <TextArea label="Description" name="description" id={`${plan.id}-desc`} required defaultValue={plan.description} rows={3} />
              <TextArea label="Features" name="features" id={`${plan.id}-features`} defaultValue={plan.features} rows={4} />
              <div className="md:col-span-2">
                <SubmitButton className={buttonClass}>Save plan</SubmitButton>
              </div>
            </form>
            <DeleteForm action={deletePricingAction} id={plan.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
