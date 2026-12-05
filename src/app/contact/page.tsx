import type { Metadata } from "next";
import { sendContact } from "@/app/actions/contact";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Contact", description: "Write to the Latchwell desk." };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const support = await prisma.setting.findUnique({ where: { key: "supportEmail" } });
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-12 lg:grid-cols-2">
      <div>
        <PageIntro
          eyebrow="Contact"
          title="Ask about a rule, not a firmware update."
          lede={`Messages land in the admin contact desk. The published address is ${support?.value ?? "desk@latchwell.test"}.`}
        />
        <form action={sendContact} className="panel mt-6 space-y-4 p-5">
          <Banner notice={query.notice} error={query.error} />
          <Field label="Name" name="name" required autoComplete="name" />
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Field label="Subject" name="subject" required />
          <TextArea label="Message" name="message" required rows={6} />
          <SubmitButton className={buttonClass} pendingLabel="Sending">
            Send message
          </SubmitButton>
        </form>
      </div>
      <aside className="panel h-fit p-5 text-sm leading-relaxed text-muted">
        <h2 className="font-serif text-2xl text-foreground">What we can answer</h2>
        <p className="mt-3">
          Why an away scene was blocked, how to turn coordinatorEnabled off for a rehearsal, and which role can edit house rules. We cannot reach a physical lock from this app.
        </p>
      </aside>
    </div>
  );
}
