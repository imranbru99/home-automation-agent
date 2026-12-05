"use server";

import { writeAudit } from "@/lib/audit";
import { field, safeNextPath } from "@/lib/form";
import { can, requireUser } from "@/lib/guards";
import { enqueueSceneRun } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { done, fail } from "@/lib/redirects";

export async function queueScene(formData: FormData) {
  const user = await requireUser();
  if (!can(user, "scenes.run")) fail("/scenes", "Your role cannot queue a scene.");
  if (!user.homeId) fail("/scenes", "This account is not linked to a household.");
  const sceneId = field(formData, "sceneId");
  const scene = await prisma.scene.findUnique({ where: { id: sceneId } });
  if (!scene || scene.homeId !== user.homeId) fail("/scenes", "That scene is not in your household.");
  const job = await enqueueSceneRun(scene.id, user.id);
  await writeAudit({
    userId: user.id,
    action: "scene.queue",
    entity: "Job",
    entityId: job.id,
    meta: scene.name,
  });
  const back = safeNextPath(field(formData, "return") || "/scenes");
  done(back, `${scene.name} is queued. Process SCENE_RUN from Admin → Jobs or npm run jobs.`, [
    "/dashboard",
    "/runs",
    "/scenes",
    `/scenes/${scene.id}`,
  ]);
}
