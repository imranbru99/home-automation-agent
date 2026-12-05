import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = {
  title: "Features",
  description: "House rules, a SCENE_RUN job, role permissions, and a written decision for every scene.",
};

const items = [
  ["Four device kinds", "Lights store on and brightness. Locks store locked. Thermostats store mode and setpointC. Plugs store on. State is JSON in SQLite."],
  ["Scenes", "A scene has a mode: home, away, or sleep. Each step points at one device and a target JSON document."],
  ["STAY_HOME_LOCK", "When the rule is active, an away scene that sets any lock to unlocked is blocked. Home and sleep modes are not covered by this rule. An away scene that keeps the lock engaged can still complete."],
  ["COMFORT_BAND", "Thermostat targets must be numbers from 16 through 26 degrees Celsius. A setpoint outside that band blocks the scene."],
  ["coordinatorEnabled", "The settings flag. When it is false, the worker writes targets and skips both checks. The note says the flag was off."],
  ["SCENE_RUN jobs", "Queue from the household desk or the admin jobs page. npm run jobs and the admin button drain pending rows."],
  ["Permissions in the database", "Roles and permissions are rows. Staff receive admin.access and the household permissions. They do not receive roles.manage or users.delete."],
  ["Audit and CSV", "Mutations land in the audit log. Scene runs export as CSV with formula characters neutralized."],
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro
        eyebrow="Features"
        title="The coordinator is code, not a prompt."
        lede="Rules live in src/lib/coordinator.ts. The database says which of those rules are active for a house."
      />
      <div className="mt-8 space-y-4">
        {items.map(([title, body]) => (
          <article key={title} className="panel p-5">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
