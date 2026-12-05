import { notifyUser, writeAudit } from "./audit";
import { decideScene, parseTarget } from "./coordinator";
import { isDeviceKind, isSceneMode, mergeState, type DeviceKind } from "./devices";
import { prisma } from "./prisma";
import { coordinatorEnabled } from "./settings";

export async function enqueueSceneRun(sceneId: string, userId: string) {
  return prisma.job.create({
    data: {
      type: "SCENE_RUN",
      payload: JSON.stringify({ sceneId, userId }),
      status: "pending",
    },
  });
}

export async function runSceneJob(sceneId: string, userId: string) {
  const scene = await prisma.scene.findUnique({
    where: { id: sceneId },
    include: {
      actions: { include: { device: true } },
      home: { include: { rules: true } },
    },
  });
  if (!scene) throw new Error("Scene not found");
  if (!isSceneMode(scene.mode)) throw new Error(`Scene mode ${scene.mode} is not supported`);

  const planned = scene.actions.map((action) => {
    if (!isDeviceKind(action.device.kind)) {
      throw new Error(`Device ${action.device.name} has unknown kind ${action.device.kind}`);
    }
    return {
      deviceId: action.deviceId,
      deviceName: action.device.name,
      kind: action.device.kind,
      currentRaw: action.device.state,
      targetRaw: action.target,
      target: parseTarget(action.target),
    };
  });

  const enabled = await coordinatorEnabled();
  const decision = decideScene({
    sceneName: scene.name,
    mode: scene.mode,
    actions: planned.map((action) => ({
      deviceId: action.deviceId,
      deviceName: action.deviceName,
      kind: action.kind as DeviceKind,
      target: action.target,
    })),
    rules: scene.home.rules.map((rule) => ({
      code: rule.code,
      description: rule.description,
      active: rule.active,
    })),
    coordinatorEnabled: enabled,
  });

  const actor = await prisma.user.findUnique({ where: { id: userId } });

  await prisma.$transaction(async (tx) => {
    if (decision.status === "completed") {
      for (const action of planned) {
        await tx.device.update({
          where: { id: action.deviceId },
          data: { state: mergeState(action.kind as DeviceKind, action.currentRaw, action.targetRaw) },
        });
      }
    }
    await tx.sceneRun.create({
      data: {
        homeId: scene.homeId,
        sceneId: scene.id,
        userId: actor?.id ?? null,
        status: decision.status,
        note: decision.note,
      },
    });
  });

  if (actor) {
    await notifyUser(actor.id, decision.status === "blocked" ? "Scene blocked" : "Scene completed", decision.note);
  }
  await writeAudit({
    userId: actor?.id,
    action: "scene.run",
    entity: "Scene",
    entityId: scene.id,
    meta: `${decision.status}: ${decision.note}`,
  });

  return decision;
}

export async function processJob(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return { id: jobId, status: "missing" as const };
  if (job.status === "running") return { id: jobId, status: "running" as const };

  await prisma.job.update({
    where: { id: jobId },
    data: { status: "running", attempts: { increment: 1 }, lastError: "" },
  });

  try {
    if (job.type !== "SCENE_RUN") throw new Error(`Unknown job type ${job.type}`);
    const payload = JSON.parse(job.payload) as { sceneId?: string; userId?: string };
    if (!payload.sceneId || !payload.userId) throw new Error("Job payload needs sceneId and userId");
    await runSceneJob(payload.sceneId, payload.userId);
    await prisma.job.update({ where: { id: jobId }, data: { status: "succeeded", lastError: "" } });
    return { id: jobId, status: "succeeded" as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    await prisma.job.update({
      where: { id: jobId },
      data: { status: "failed", lastError: message.slice(0, 500) },
    });
    return { id: jobId, status: "failed" as const, error: message };
  }
}

export async function processPendingJobs(limit = 25) {
  const pending = await prisma.job.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  const results = [];
  for (const job of pending) {
    results.push(await processJob(job.id));
  }
  return results;
}
