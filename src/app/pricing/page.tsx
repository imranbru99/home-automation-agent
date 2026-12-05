import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { money } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Pricing", description: "Resident, household, and estate plans for Latchwell." };

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <PageIntro
        eyebrow="Pricing"
        title="One coordinator, three seats."
        lede="These prices are the catalog. The app does not take payment."
      />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={`panel flex flex-col p-5 ${plan.highlighted ? "border-accent" : ""}`}>
            <h2 className="font-serif text-3xl">{plan.name}</h2>
            <p className="mt-2 text-3xl font-semibold">
              {money(plan.priceMonthly)}
              <span className="text-base font-normal text-muted"> / month</span>
            </p>
            <p className="mt-3 text-sm text-muted">{plan.description}</p>
            <ul className="mt-4 flex-1 space-y-2 text-sm">
              {plan.features.split("\n").filter(Boolean).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <Link href="/register" className={`${buttonClass} mt-8`}>
        Create a resident account
      </Link>
    </div>
  );
}
