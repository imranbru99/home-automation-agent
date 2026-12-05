import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description: "Latchwell is a household coordinator that stores device state and refuses unsafe scene runs.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro
        eyebrow="About"
        title="A desk for the house, not a hub for the hardware."
        lede="Latchwell is the record of what a household asked for and what the coordinator allowed."
      />
      <div className="prose-desk mt-8 text-base">
        <p>
          Maple Court is the seeded house: an entry, a living room, a kitchen, a hall, and a primary bedroom. Each device has a kind and a JSON state. A scene is a named list of targets with a mode of home, away, or sleep.
        </p>
        <h2>Who uses it</h2>
        <p>
          Residents queue scenes and read the result. House managers keep rooms, devices, rules, and the job queue. Admins also edit roles and can delete users. Staff cannot do those two things, even from a crafted form.
        </p>
        <h2>What it refuses to do</h2>
        <ul>
          <li>No Zigbee, Z-Wave, Matter, MQTT, or vendor cloud calls.</li>
          <li>No paid model API. The coordinator is ordinary TypeScript.</li>
          <li>No partial apply. If one target conflicts, the scene writes nothing.</li>
        </ul>
        <h2>The decision</h2>
        <p>
          Every processed SCENE_RUN job inserts a SceneRun row. Status is completed or blocked. The note is the reason, including the device name and the rule code when a run is refused.
        </p>
      </div>
    </div>
  );
}
