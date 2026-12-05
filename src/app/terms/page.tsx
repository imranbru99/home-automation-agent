import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Terms", description: "What Latchwell promises and what it does not control." };

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro eyebrow="Terms" title="A record of intent, not a locksmith." lede="Using the desk means you accept these limits." />
      <div className="prose-desk">
        <p>
          Latchwell writes JSON state for devices you define. It does not operate hardware. A completed scene means the database now matches the targets. A blocked scene means the database was left alone and a note explains the rule.
        </p>
        <p>
          House managers are responsible for the rules they mark active. Turning coordinatorEnabled off writes targets without those checks. That switch is deliberate and audited.
        </p>
        <p>
          Plan prices on the public site are descriptive. This build does not bill anyone. Do not rely on the seeded passwords outside a private evaluation.
        </p>
      </div>
    </div>
  );
}
