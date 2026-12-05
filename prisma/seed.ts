import bcrypt from "bcryptjs";
import { decideScene, type PlannedAction, type RuleView } from "../src/lib/coordinator";
import type { DeviceKind } from "../src/lib/devices";
import { prisma } from "../src/lib/prisma";

const permissions = [
  ["admin.access", "Open the admin desk"],
  ["homes.manage", "Create and edit households"],
  ["rooms.manage", "Create and edit rooms"],
  ["devices.manage", "Create and edit devices"],
  ["scenes.manage", "Create and edit scenes"],
  ["scenes.run", "Queue a scene run"],
  ["rules.manage", "Create and edit house rules"],
  ["users.manage", "Create and edit users"],
  ["users.delete", "Delete users"],
  ["roles.manage", "Edit roles and their permissions"],
  ["audit.read", "Read the audit log"],
  ["jobs.manage", "Process the job queue"],
  ["settings.manage", "Edit settings"],
  ["blog.manage", "Edit house notes"],
  ["notifications.manage", "Manage alerts"],
  ["content.manage", "Edit testimonials, pricing, media, and contact messages"],
] as const;

const staffDenied = new Set(["users.delete", "roles.manage"]);
const userAllowed = new Set(["scenes.run"]);

type Target = Record<string, unknown>;

const devices = [
  {
    key: "front",
    room: "Entry",
    name: "Front door",
    kind: "lock" as DeviceKind,
    sleep: { locked: true },
    away: { locked: false },
    evening: { locked: true },
  },
  {
    key: "sconce",
    room: "Entry",
    name: "Entry sconce",
    kind: "light" as DeviceKind,
    sleep: { on: false, brightness: 10 },
    away: { on: false, brightness: 0 },
    evening: { on: true, brightness: 60 },
  },
  {
    key: "sofa",
    room: "Living room",
    name: "Sofa lamp",
    kind: "light" as DeviceKind,
    sleep: { on: false, brightness: 0 },
    away: { on: false, brightness: 0 },
    evening: { on: true, brightness: 70 },
  },
  {
    key: "hall",
    room: "Hall",
    name: "Hall thermostat",
    kind: "thermostat" as DeviceKind,
    sleep: { mode: "heat", setpointC: 18 },
    away: { mode: "heat", setpointC: 16 },
    evening: { mode: "heat", setpointC: 21 },
  },
  {
    key: "kettle",
    room: "Kitchen",
    name: "Kettle plug",
    kind: "plug" as DeviceKind,
    sleep: { on: false },
    away: { on: false },
    evening: { on: true },
  },
  {
    key: "reading",
    room: "Primary bedroom",
    name: "Reading lamp",
    kind: "light" as DeviceKind,
    sleep: { on: true, brightness: 15 },
    away: { on: false, brightness: 0 },
    evening: { on: false, brightness: 0 },
  },
];

function plans(mode: "sleep" | "away" | "evening", ids: Record<string, string>): PlannedAction[] {
  return devices.map((device) => ({
    deviceId: ids[device.key],
    deviceName: device.name,
    kind: device.kind,
    target: device[mode] as Target,
  }));
}

async function main() {
  await prisma.job.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.sceneRun.deleteMany();
  await prisma.sceneAction.deleteMany();
  await prisma.scene.deleteMany();
  await prisma.houseRule.deleteMany();
  await prisma.device.deleteMany();
  await prisma.room.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.home.deleteMany();

  const permissionRows = await Promise.all(
    permissions.map(([code, description]) => prisma.permission.create({ data: { code, description } })),
  );
  const byCode = Object.fromEntries(permissionRows.map((row) => [row.code, row]));

  const [adminRole, staffRole, userRole] = await Promise.all([
    prisma.role.create({
      data: {
        name: "ADMIN",
        description: "Full household control, including roles and user deletion.",
      },
    }),
    prisma.role.create({
      data: {
        name: "STAFF",
        description: "House manager. Can run the admin desk, but cannot edit roles or delete users.",
      },
    }),
    prisma.role.create({
      data: {
        name: "USER",
        description: "Resident. Can read the house and queue scenes.",
      },
    }),
  ]);

  await prisma.rolePermission.createMany({
    data: [
      ...permissionRows.map((permission) => ({ roleId: adminRole.id, permissionId: permission.id })),
      ...permissionRows
        .filter((permission) => !staffDenied.has(permission.code))
        .map((permission) => ({ roleId: staffRole.id, permissionId: permission.id })),
      ...permissionRows
        .filter((permission) => userAllowed.has(permission.code))
        .map((permission) => ({ roleId: userRole.id, permissionId: permission.id })),
    ],
  });

  const home = await prisma.home.create({
    data: {
      name: "Maple Court",
      address: "18 Birch Lane, Hudson, New York",
      timezone: "America/New_York",
      notes: "Nora is home on weeknights. The stay-home lock rule stays active until she marks herself away.",
    },
  });

  const roomSpecs = [
    ["Entry", "Main", "The latch and the sconce sit on the street wall."],
    ["Living room", "Main", "The sofa lamp faces the birch window."],
    ["Kitchen", "Main", "The kettle plug is the only switched outlet recorded on this desk."],
    ["Hall", "Main", "The main-floor thermostat is on the hall wall, outside the bedroom."],
    ["Primary bedroom", "Upper", "Reading lamp on Nora's side of the bed."],
  ] as const;
  const roomIds: Record<string, string> = {};
  for (const [name, floor, notes] of roomSpecs) {
    const room = await prisma.room.create({ data: { homeId: home.id, name, floor, notes } });
    roomIds[name] = room.id;
  }

  const deviceIds: Record<string, string> = {};
  for (const device of devices) {
    const row = await prisma.device.create({
      data: {
        homeId: home.id,
        roomId: roomIds[device.room],
        kind: device.kind,
        name: device.name,
        state: JSON.stringify(device.sleep),
      },
    });
    deviceIds[device.key] = row.id;
  }

  const rules: RuleView[] = [
    {
      code: "STAY_HOME_LOCK",
      description: "While a resident is staying in, an away scene may not unlock any lock. The whole scene is refused and no other target is written.",
      active: true,
    },
    {
      code: "COMFORT_BAND",
      description: "Thermostat targets must be a number from 16 through 26 degrees Celsius.",
      active: true,
    },
    {
      code: "GUEST_UNLOCK",
      description: "Reminder only. This code has no coordinator check. Leave it inactive unless you want the run note to say it was ignored.",
      active: false,
    },
  ];
  for (const rule of rules) {
    await prisma.houseRule.create({ data: { homeId: home.id, ...rule } });
  }

  const away = await prisma.scene.create({
    data: {
      homeId: home.id,
      name: "Leave for the train",
      mode: "away",
      description: "Written for a pet sitter: unlock the front door, darken the lamps, set the hall to 16°C, and switch the kettle off. The stay-home lock rule refuses it while Nora is in.",
    },
  });
  const sleep = await prisma.scene.create({
    data: {
      homeId: home.id,
      name: "Lights for sleep",
      mode: "sleep",
      description: "Lock the front door, leave the reading lamp at 15%, and hold the hall at 18°C. This run is allowed.",
    },
  });
  const evening = await prisma.scene.create({
    data: {
      homeId: home.id,
      name: "Evening in",
      mode: "home",
      description: "Door locked, entry and sofa lamps up, kettle on, hall at 21°C. Not run yet.",
    },
  });

  async function writeSteps(sceneId: string, mode: "sleep" | "away" | "evening") {
    for (const device of devices) {
      await prisma.sceneAction.create({
        data: {
          sceneId,
          deviceId: deviceIds[device.key],
          target: JSON.stringify(device[mode]),
        },
      });
    }
  }
  await writeSteps(away.id, "away");
  await writeSteps(sleep.id, "sleep");
  await writeSteps(evening.id, "evening");

  const adminHash = await bcrypt.hash("Admin12345!", 10);
  const staffHash = await bcrypt.hash("Staff12345!", 10);
  const userHash = await bcrypt.hash("User12345!", 10);

  const admin = await prisma.user.create({
    data: {
      email: "admin@homeauto.test",
      name: "Ada Rahman",
      passwordHash: adminHash,
      title: "Household admin",
      bio: "Keeps the role catalog and the audit trail for Maple Court.",
      roleId: adminRole.id,
      homeId: home.id,
    },
  });
  const staff = await prisma.user.create({
    data: {
      email: "staff@homeauto.test",
      name: "Miles Okonkwo",
      passwordHash: staffHash,
      title: "House manager",
      bio: "Edits rooms, devices, scenes, and rules. Cannot delete a resident or change a role.",
      roleId: staffRole.id,
      homeId: home.id,
    },
  });
  const resident = await prisma.user.create({
    data: {
      email: "user@homeauto.test",
      name: "Nora Ellison",
      passwordHash: userHash,
      title: "Resident",
      bio: "Home on weeknights. Queues sleep after the late train and expects the front door to stay locked.",
      roleId: userRole.id,
      homeId: home.id,
      notifyOnRun: true,
    },
  });

  const activeRules = rules.filter((rule) => rule.active);
  const sleepDecision = decideScene({
    sceneName: sleep.name,
    mode: "sleep",
    actions: plans("sleep", deviceIds),
    rules: activeRules,
    coordinatorEnabled: true,
  });
  const awayDecision = decideScene({
    sceneName: away.name,
    mode: "away",
    actions: plans("away", deviceIds),
    rules: activeRules,
    coordinatorEnabled: true,
  });

  const sleepRun = await prisma.sceneRun.create({
    data: {
      homeId: home.id,
      sceneId: sleep.id,
      userId: resident.id,
      status: sleepDecision.status,
      note: sleepDecision.note,
      createdAt: new Date("2026-12-03T02:10:00.000Z"),
    },
  });
  const awayRun = await prisma.sceneRun.create({
    data: {
      homeId: home.id,
      sceneId: away.id,
      userId: resident.id,
      status: awayDecision.status,
      note: awayDecision.note,
      createdAt: new Date("2026-12-03T22:40:00.000Z"),
    },
  });

  await prisma.job.create({
    data: {
      type: "SCENE_RUN",
      payload: JSON.stringify({ sceneId: sleep.id, userId: resident.id }),
      status: "succeeded",
      attempts: 1,
      createdAt: new Date("2026-12-03T02:09:00.000Z"),
    },
  });
  await prisma.job.create({
    data: {
      type: "SCENE_RUN",
      payload: JSON.stringify({ sceneId: away.id, userId: resident.id }),
      status: "pending",
      attempts: 0,
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: resident.id,
        title: "Scene completed",
        body: sleepDecision.note,
        read: true,
        createdAt: new Date("2026-12-03T02:10:00.000Z"),
      },
      {
        userId: resident.id,
        title: "Scene blocked",
        body: awayDecision.note,
        read: false,
        createdAt: new Date("2026-12-03T22:40:00.000Z"),
      },
      {
        userId: staff.id,
        title: "Away scene is still queued",
        body: "Nora queued Leave for the train again. Process the pending SCENE_RUN job. The stay-home lock rule should block it.",
        read: false,
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      {
        userId: resident.id,
        action: "scene.run",
        entity: "Scene",
        entityId: sleep.id,
        meta: `${sleepRun.status}: ${sleepDecision.note}`.slice(0, 500),
        createdAt: new Date("2026-12-03T02:10:00.000Z"),
      },
      {
        userId: resident.id,
        action: "scene.run",
        entity: "Scene",
        entityId: away.id,
        meta: `${awayRun.status}: ${awayDecision.note}`.slice(0, 500),
        createdAt: new Date("2026-12-03T22:40:00.000Z"),
      },
      {
        userId: admin.id,
        action: "rule.update",
        entity: "HouseRule",
        entityId: home.id,
        meta: "STAY_HOME_LOCK left active for weeknights",
      },
    ],
  });

  await prisma.setting.createMany({
    data: [
      { key: "coordinatorEnabled", value: "true" },
      { key: "supportEmail", value: "desk@latchwell.test" },
      { key: "publicName", value: "Latchwell" },
      { key: "defaultHomeId", value: home.id },
    ],
  });

  await prisma.blogPost.createMany({
    data: [
      {
        slug: "away-scene-stops-at-the-lock",
        title: "Why the away scene stops at the front door",
        excerpt: "Leave for the train asks the front door to unlock. STAY_HOME_LOCK is active, so Maple Court records a blocked run and changes nothing else.",
        authorName: "Ada Rahman",
        publishedAt: new Date("2026-11-18T15:00:00.000Z"),
        content: `Nora wrote Leave for the train for a sitter who needed the latch open. The scene also darkens the sconce, the sofa lamp, and the reading lamp, sets the hall thermostat to 16°C, and turns the kettle plug off.

## What the coordinator sees

The scene mode is away. The Front door target is {"locked": false}. House rule STAY_HOME_LOCK is active because Nora is still in the house on weeknights.

## What it refuses

The worker does not unlock the door, and it does not apply the other targets either. A blocked scene is atomic. The SceneRun note names the door and the rule. Device JSON stays on the last completed scene, which is Lights for sleep.

## What would pass

An away scene that keeps the lock engaged can complete. Turning the rule inactive also lets the unlock through. Setting coordinatorEnabled to false skips the check on purpose and says so in the note.`,
      },
      {
        slug: "what-a-sleep-scene-writes",
        title: "What Lights for sleep actually writes",
        excerpt: "The sleep scene locks the front door, leaves a 15% reading lamp, and holds the hall at 18°C. That run completed.",
        authorName: "Miles Okonkwo",
        publishedAt: new Date("2026-11-20T15:00:00.000Z"),
        content: `Lights for sleep is mode sleep. STAY_HOME_LOCK only watches away scenes, so a locked target is not a conflict. The hall setpoint is 18°C, inside the 16–26°C comfort band.

## Stored state

After the completed run, Maple Court holds:

- Front door locked
- Entry sconce off, with brightness 10 stored
- Sofa lamp off
- Hall thermostat heat at 18°C
- Kettle plug off
- Reading lamp on at 15%

## The job

The historical SCENE_RUN row for this scene is already succeeded. Queueing it again creates a new pending job. Processing that job writes the same targets and adds another completed SceneRun.`,
      },
      {
        slug: "the-job-that-records-the-decision",
        title: "The job that records the decision",
        excerpt: "Residents queue a scene. The database does not change until npm run jobs or the admin button drains SCENE_RUN.",
        authorName: "Nora Ellison",
        publishedAt: new Date("2026-11-28T15:00:00.000Z"),
        content: `The desk button creates a Job with type SCENE_RUN and a payload of sceneId plus userId. Status starts at pending.

## Who runs it

A house manager opens Admin, then Jobs, and chooses Process pending jobs. The same function is npm run jobs. Retry runs one job immediately, even if it already succeeded, and writes a fresh decision.

## What gets stored

A completed job merges each target onto the device and inserts a SceneRun with status completed. A blocked job inserts status blocked and leaves every device alone. Both paths audit scene.run and, when alerts are on, notify the person in the payload.

There is no radio in this path. The state you read on the device page is the state the worker wrote.`,
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        author: "Nora Ellison",
        role: "Resident",
        company: "Maple Court",
        quote: "I queued Leave for the train by habit while I was still upstairs. The desk blocked the unlock and left the reading lamp where the sleep scene put it.",
        rating: 5,
      },
      {
        author: "Miles Okonkwo",
        role: "House manager",
        company: "Birch Lane houses",
        quote: "I can edit the comfort band and the device list. I cannot delete Nora's account or rewrite the role catalog. That split is the point.",
        rating: 5,
      },
      {
        author: "Helen Cho",
        role: "Night-shift nurse",
        company: "Hudson",
        quote: "Sleep mode is the only scene I trust at 1 a.m. The door target is locked, and the note says the run completed.",
        rating: 4,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Resident",
        priceMonthly: 0,
        description: "One household on the default home, with scene queue and decision history.",
        features: "Read rooms and devices\nQueue scenes you can access\nAlerts for your own runs",
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Household",
        priceMonthly: 18,
        description: "A manager seat for rules, devices, and the SCENE_RUN button.",
        features: "Rooms, devices, and scenes\nHouse rules with real checks\nJob queue and run CSV\nAudit log",
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Estate",
        priceMonthly: 48,
        description: "Several households, role edits, and the right to remove an account.",
        features: "Everything in Household\nRole and permission editor\nDelete users\nDefault home for new residents",
        highlighted: false,
        sortOrder: 3,
      },
    ],
  });

  await prisma.contactMessage.create({
    data: {
      name: "Helen Cho",
      email: "helen.cho@example.com",
      subject: "Away scene blocked after midnight",
      message: "I queued Leave for the train from the bedroom and the front door stayed locked. Please confirm that is STAY_HOME_LOCK and not a failed write.",
      status: "new",
    },
  });

  await prisma.mediaAsset.createMany({
    data: [
      {
        filename: "entry.svg",
        mimeType: "image/svg+xml",
        url: "/media/entry.svg",
        alt: "Line drawing of a front door and a wall sconce",
        uploadedById: admin.id,
      },
      {
        filename: "living.svg",
        mimeType: "image/svg+xml",
        url: "/media/living.svg",
        alt: "Line drawing of a sofa and a floor lamp",
        uploadedById: staff.id,
      },
      {
        filename: "kitchen.svg",
        mimeType: "image/svg+xml",
        url: "/media/kitchen.svg",
        alt: "Line drawing of a kettle on a counter",
        uploadedById: staff.id,
      },
      {
        filename: "bedroom.svg",
        mimeType: "image/svg+xml",
        url: "/media/bedroom.svg",
        alt: "Line drawing of a bed and a low reading lamp",
        uploadedById: resident.id,
      },
    ],
  });

  if (!byCode["scenes.run"]) throw new Error("scenes.run permission missing");
  console.log(`Seeded Maple Court. Sleep run ${sleepDecision.status}. Away run ${awayDecision.status}.`);
}

main()
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
