import type { Metadata } from "next";
import { updateAlerts } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { Banner, CheckboxField, PageIntro } from "@/components/ui";
import { requireUser } from "@/lib/guards";
import { coordinatorEnabled } from "@/lib/settings";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  const enabled = await coordinatorEnabled();
  return (
    <div className="mx-auto w-full max-w-xl space-y-6 px-4 py-8">
      <PageIntro
        eyebrow="Settings"
        title="Your alerts."
        lede={`The household coordinator is ${enabled ? "on" : "off"}. Managers change that flag under Admin → Settings.`}
      />
      <Banner notice={query.notice} />
      <form action={updateAlerts} className="panel space-y-4 p-5">
        <CheckboxField label="Notify me when a scene I queued is completed or blocked" name="notifyOnRun" defaultChecked={user.notifyOnRun} />
        <SubmitButton className={buttonClass}>Save alerts</SubmitButton>
      </form>
    </div>
  );
}
