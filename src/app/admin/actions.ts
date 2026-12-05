"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { writeAudit } from "@/lib/audit";
import { COORDINATOR_RULES } from "@/lib/coordinator";
import { defaultState, isDeviceKind, isSceneMode, stateFromForm } from "@/lib/devices";
import { checked, confirmed, emailOk, field, slugify } from "@/lib/form";
import { canDeleteUsers, canEditRoles, requireAdmin, requirePermission, requireStaff } from "@/lib/guards";
import { enqueueSceneRun, processJob, processPendingJobs } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { done, fail } from "@/lib/redirects";

function ruleCode(value: string) {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
}

export async function processJobsAction() {
  const actor = await requirePermission("jobs.manage");
  const results = await processPendingJobs(50);
  const failed = results.filter((result) => result.status === "failed").length;
  await writeAudit({
    userId: actor.id,
    action: "jobs.process",
    entity: "Job",
    meta: `Processed ${results.length}, failed ${failed}`,
  });
  done("/admin/jobs", `Processed ${results.length} job(s). Failed: ${failed}.`, ["/admin", "/admin/runs", "/dashboard", "/runs"]);
}

export async function retryJobAction(formData: FormData) {
  const actor = await requirePermission("jobs.manage");
  const id = field(formData, "id");
  const result = await processJob(id);
  await writeAudit({ userId: actor.id, action: "jobs.retry", entity: "Job", entityId: id, meta: result.status });
  done("/admin/jobs", `Job ${result.status}.`, ["/admin/runs", "/dashboard", "/runs"]);
}

export async function deleteJobAction(formData: FormData) {
  const actor = await requirePermission("jobs.manage");
  if (!confirmed(formData)) fail("/admin/jobs", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.job.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "jobs.delete", entity: "Job", entityId: id });
  done("/admin/jobs", "Job removed.");
}

export async function createJobAction(formData: FormData) {
  const actor = await requirePermission("jobs.manage");
  const sceneId = field(formData, "sceneId");
  const scene = await prisma.scene.findUnique({ where: { id: sceneId } });
  if (!scene) fail("/admin/jobs", "Choose a scene.");
  const job = await enqueueSceneRun(scene.id, actor.id);
  await writeAudit({ userId: actor.id, action: "scene.queue", entity: "Job", entityId: job.id, meta: scene.name });
  done("/admin/jobs", `${scene.name} queued as SCENE_RUN.`);
}

export async function saveHomeAction(formData: FormData) {
  const actor = await requirePermission("homes.manage");
  const id = field(formData, "id");
  const name = field(formData, "name");
  const address = field(formData, "address");
  const timezone = field(formData, "timezone") || "America/New_York";
  const notes = field(formData, "notes");
  if (name.length < 2 || address.length < 4) fail("/admin/homes", "Name and address are required.");
  if (id) {
    await prisma.home.update({ where: { id }, data: { name, address, timezone, notes } });
    await writeAudit({ userId: actor.id, action: "home.update", entity: "Home", entityId: id, meta: name });
    done("/admin/homes", "Household saved.", ["/dashboard"]);
  }
  const home = await prisma.home.create({ data: { name, address, timezone, notes } });
  await writeAudit({ userId: actor.id, action: "home.create", entity: "Home", entityId: home.id, meta: name });
  done("/admin/homes", "Household created.", ["/admin/settings"]);
}

export async function deleteHomeAction(formData: FormData) {
  const actor = await requirePermission("homes.manage");
  if (!canEditRoles(actor)) fail("/admin/homes", "Only an admin can delete a household.");
  if (!confirmed(formData)) fail("/admin/homes", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.home.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "home.delete", entity: "Home", entityId: id });
  done("/admin/homes", "Household deleted. Residents were unlinked.", ["/dashboard"]);
}

export async function saveRoomAction(formData: FormData) {
  const actor = await requirePermission("rooms.manage");
  const id = field(formData, "id");
  const homeId = field(formData, "homeId");
  const name = field(formData, "name");
  const floor = field(formData, "floor") || "Main";
  const notes = field(formData, "notes");
  if (!homeId || name.length < 2) fail("/admin/rooms", "Choose a household and name the room.");
  if (id) {
    const room = await prisma.room.findUnique({ where: { id } });
    if (!room) fail("/admin/rooms", "Room not found.");
    if (room.homeId !== homeId) {
      const devices = await prisma.device.count({ where: { roomId: id } });
      if (devices > 0) fail("/admin/rooms", "Move devices out before changing the household.");
    }
    await prisma.room.update({ where: { id }, data: { homeId, name, floor, notes } });
    await writeAudit({ userId: actor.id, action: "room.update", entity: "Room", entityId: id, meta: name });
    done("/admin/rooms", "Room saved.", ["/rooms", "/dashboard"]);
  }
  const room = await prisma.room.create({ data: { homeId, name, floor, notes } });
  await writeAudit({ userId: actor.id, action: "room.create", entity: "Room", entityId: room.id, meta: name });
  done("/admin/rooms", "Room created.", ["/rooms"]);
}

export async function deleteRoomAction(formData: FormData) {
  const actor = await requirePermission("rooms.manage");
  if (!confirmed(formData)) fail("/admin/rooms", "Confirm the delete.");
  const id = field(formData, "id");
  const devices = await prisma.device.count({ where: { roomId: id } });
  if (devices > 0) fail("/admin/rooms", "Delete or move the devices in this room first.");
  await prisma.room.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "room.delete", entity: "Room", entityId: id });
  done("/admin/rooms", "Room deleted.", ["/rooms"]);
}

export async function saveDeviceAction(formData: FormData) {
  const actor = await requirePermission("devices.manage");
  const id = field(formData, "id");
  const homeId = field(formData, "homeId");
  const roomId = field(formData, "roomId");
  const kind = field(formData, "kind");
  const name = field(formData, "name");
  if (!isDeviceKind(kind) || name.length < 2) fail("/admin/devices", "Name the device and choose light, lock, thermostat, or plug.");
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room || room.homeId !== homeId) fail("/admin/devices", "That room is not in the chosen household.");
  if (id) {
    const existing = await prisma.device.findUnique({ where: { id } });
    if (!existing) fail("/admin/devices", "Device not found.");
    if (existing.kind !== kind) {
      const actions = await prisma.sceneAction.count({ where: { deviceId: id } });
      if (actions > 0) fail("/admin/devices", "Remove scene steps before changing the device kind.");
    }
    const state =
      existing.kind === kind ? JSON.stringify(stateFromForm(kind, formData)) : JSON.stringify(defaultState(kind));
    await prisma.device.update({ where: { id }, data: { homeId, roomId, kind, name, state } });
    await writeAudit({ userId: actor.id, action: "device.update", entity: "Device", entityId: id, meta: name });
    done("/admin/devices", "Device saved.", ["/devices", "/dashboard"]);
  }
  const device = await prisma.device.create({
    data: { homeId, roomId, kind, name, state: JSON.stringify(defaultState(kind)) },
  });
  await writeAudit({ userId: actor.id, action: "device.create", entity: "Device", entityId: device.id, meta: name });
  done("/admin/devices", "Device created with its default state. Edit the row to set the current reading.", ["/devices"]);
}

export async function deleteDeviceAction(formData: FormData) {
  const actor = await requirePermission("devices.manage");
  if (!confirmed(formData)) fail("/admin/devices", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.device.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "device.delete", entity: "Device", entityId: id });
  done("/admin/devices", "Device deleted. Scene steps that pointed at it were removed.", ["/devices", "/scenes"]);
}

export async function saveSceneAction(formData: FormData) {
  const actor = await requirePermission("scenes.manage");
  const id = field(formData, "id");
  const homeId = field(formData, "homeId");
  const name = field(formData, "name");
  const mode = field(formData, "mode");
  const description = field(formData, "description");
  if (!isSceneMode(mode) || name.length < 2) fail(id ? `/admin/scenes/${id}` : "/admin/scenes", "Name the scene and choose home, away, or sleep.");
  const home = await prisma.home.findUnique({ where: { id: homeId } });
  if (!home) fail("/admin/scenes", "Choose a household.");
  if (id) {
    const scene = await prisma.scene.findUnique({ where: { id } });
    if (!scene) fail("/admin/scenes", "Scene not found.");
    if (scene.homeId !== homeId) {
      const actions = await prisma.sceneAction.count({ where: { sceneId: id } });
      if (actions > 0) fail(`/admin/scenes/${id}`, "Remove device steps before moving the scene to another household.");
    }
    await prisma.scene.update({ where: { id }, data: { homeId, name, mode, description } });
    await writeAudit({ userId: actor.id, action: "scene.update", entity: "Scene", entityId: id, meta: name });
    done(`/admin/scenes/${id}`, "Scene saved.", ["/admin/scenes", "/scenes"]);
  }
  const scene = await prisma.scene.create({ data: { homeId, name, mode, description } });
  await writeAudit({ userId: actor.id, action: "scene.create", entity: "Scene", entityId: scene.id, meta: name });
  done(`/admin/scenes/${scene.id}`, "Scene created. Add device targets next.", ["/admin/scenes", "/scenes"]);
}

export async function deleteSceneAction(formData: FormData) {
  const actor = await requirePermission("scenes.manage");
  if (!confirmed(formData)) fail("/admin/scenes", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.scene.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "scene.delete", entity: "Scene", entityId: id });
  done("/admin/scenes", "Scene deleted, including its steps and run history.", ["/scenes", "/runs"]);
}

export async function saveSceneStepAction(formData: FormData) {
  const actor = await requirePermission("scenes.manage");
  const sceneId = field(formData, "sceneId");
  const deviceId = field(formData, "deviceId");
  const scene = await prisma.scene.findUnique({ where: { id: sceneId } });
  const device = await prisma.device.findUnique({ where: { id: deviceId } });
  if (!scene || !device || device.homeId !== scene.homeId || !isDeviceKind(device.kind)) {
    fail(scene ? `/admin/scenes/${sceneId}` : "/admin/scenes", "Choose a device from the same household.");
  }
  const target = JSON.stringify(stateFromForm(device.kind, formData));
  await prisma.sceneAction.upsert({
    where: { sceneId_deviceId: { sceneId, deviceId } },
    create: { sceneId, deviceId, target },
    update: { target },
  });
  await writeAudit({
    userId: actor.id,
    action: "scene.step",
    entity: "SceneAction",
    entityId: sceneId,
    meta: `${device.name} ${target}`,
  });
  done(`/admin/scenes/${sceneId}`, `Target saved for ${device.name}.`, ["/scenes", `/scenes/${sceneId}`]);
}

export async function deleteSceneStepAction(formData: FormData) {
  const actor = await requirePermission("scenes.manage");
  if (!confirmed(formData)) fail("/admin/scenes", "Confirm the delete.");
  const id = field(formData, "id");
  const step = await prisma.sceneAction.findUnique({ where: { id } });
  if (!step) fail("/admin/scenes", "Step not found.");
  await prisma.sceneAction.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "scene.step.delete", entity: "SceneAction", entityId: id });
  done(`/admin/scenes/${step.sceneId}`, "Scene step removed.", ["/scenes"]);
}

export async function saveRuleAction(formData: FormData) {
  const actor = await requirePermission("rules.manage");
  const id = field(formData, "id");
  const homeId = field(formData, "homeId");
  const code = ruleCode(field(formData, "code"));
  const description = field(formData, "description");
  const active = checked(formData, "active");
  if (!homeId || !code || description.length < 8) {
    fail("/admin/rules", "Choose a household, a code, and a description of at least 8 characters.");
  }
  const known = (COORDINATOR_RULES as readonly string[]).includes(code);
  try {
    if (id) {
      await prisma.houseRule.update({ where: { id }, data: { homeId, code, description, active } });
      await writeAudit({ userId: actor.id, action: "rule.update", entity: "HouseRule", entityId: id, meta: code });
    } else {
      const rule = await prisma.houseRule.create({ data: { homeId, code, description, active } });
      await writeAudit({ userId: actor.id, action: "rule.create", entity: "HouseRule", entityId: rule.id, meta: code });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      fail("/admin/rules", "That household already has this rule code.");
    }
    throw error;
  }
  const extra = known ? "" : " This code has no coordinator check and will be ignored at run time.";
  done("/admin/rules", `Rule ${code} saved.${extra}`, ["/rules", "/dashboard"]);
}

export async function deleteRuleAction(formData: FormData) {
  const actor = await requirePermission("rules.manage");
  if (!confirmed(formData)) fail("/admin/rules", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.houseRule.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "rule.delete", entity: "HouseRule", entityId: id });
  done("/admin/rules", "Rule deleted.", ["/rules"]);
}

export async function createUserAction(formData: FormData) {
  const actor = await requirePermission("users.manage");
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const password = field(formData, "password");
  const title = field(formData, "title");
  const homeId = field(formData, "homeId");
  if (name.length < 2 || !emailOk(email) || password.length < 8) {
    fail("/admin/users", "Name, a valid email, and a password of at least 8 characters are required.");
  }
  let roleId = field(formData, "roleId");
  if (!canEditRoles(actor)) {
    const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!userRole) fail("/admin/users", "The USER role is missing.");
    roleId = userRole.id;
  }
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) fail("/admin/users", "Choose a role.");
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, title, roleId: role.id, homeId: homeId || null },
    });
    await writeAudit({ userId: actor.id, action: "user.create", entity: "User", entityId: user.id, meta: email });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      fail("/admin/users", "That email already has an account.");
    }
    throw error;
  }
  done("/admin/users", "User created.");
}

export async function updateUserAction(formData: FormData) {
  const actor = await requirePermission("users.manage");
  const id = field(formData, "id");
  const name = field(formData, "name");
  const title = field(formData, "title");
  const homeId = field(formData, "homeId");
  if (name.length < 2) fail("/admin/users", "Name needs at least 2 characters.");
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) fail("/admin/users", "User not found.");
  let roleId = existing.roleId;
  if (canEditRoles(actor)) {
    const requested = field(formData, "roleId");
    if (requested) {
      const next = await prisma.role.findUnique({ where: { id: requested } });
      if (!next) fail("/admin/users", "Choose a role.");
      if (existing.role.name === "ADMIN" && next.name !== "ADMIN") {
        const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
        if (admins <= 1) fail("/admin/users", "Keep at least one admin.");
      }
      roleId = next.id;
    }
  }
  await prisma.user.update({
    where: { id },
    data: { name, title, homeId: homeId || null, roleId },
  });
  await writeAudit({ userId: actor.id, action: "user.update", entity: "User", entityId: id, meta: name });
  done("/admin/users", "User saved.");
}

export async function deleteUserAction(formData: FormData) {
  const actor = await requireStaff();
  if (!canDeleteUsers(actor)) fail("/admin/users", "Staff cannot delete users.");
  if (!confirmed(formData)) fail("/admin/users", "Confirm the delete.");
  const id = field(formData, "id");
  if (id === actor.id) fail("/admin/users", "You cannot delete the account you are signed in with.");
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) fail("/admin/users", "User not found.");
  if (existing.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) fail("/admin/users", "Keep at least one admin.");
  }
  await prisma.user.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "user.delete", entity: "User", entityId: id, meta: existing.email });
  done("/admin/users", "User deleted.");
}

export async function updateRoleAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = field(formData, "id");
  const description = field(formData, "description");
  const permissionIds = formData.getAll("permissionId").map((value) => String(value));
  if (description.length < 8) fail("/admin/roles", "Describe the role in at least 8 characters.");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) fail("/admin/roles", "Role not found.");
  if (role.name === "ADMIN" && permissionIds.length === 0) {
    fail("/admin/roles", "The admin role keeps its permission catalog.");
  }
  await prisma.$transaction(async (tx) => {
    await tx.role.update({ where: { id }, data: { description } });
    await tx.rolePermission.deleteMany({ where: { roleId: id } });
    if (permissionIds.length > 0) {
      await tx.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({ roleId: id, permissionId })),
      });
    }
  });
  await writeAudit({ userId: actor.id, action: "role.update", entity: "Role", entityId: id, meta: role.name });
  done("/admin/roles", `${role.name} permissions saved. Staff still cannot delete users or open this page.`);
}

export async function savePermissionAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = field(formData, "id");
  const description = field(formData, "description");
  const normalized = field(formData, "code").trim().toLowerCase();
  if (!/^[a-z0-9]+(\.[a-z0-9]+)+$/.test(normalized) || description.length < 8) {
    fail("/admin/permissions", "Use a dotted code such as scenes.run and a short description.");
  }
  try {
    if (id) {
      await prisma.permission.update({ where: { id }, data: { description } });
      await writeAudit({ userId: actor.id, action: "permission.update", entity: "Permission", entityId: id });
    } else {
      const permission = await prisma.permission.create({ data: { code: normalized, description } });
      await writeAudit({
        userId: actor.id,
        action: "permission.create",
        entity: "Permission",
        entityId: permission.id,
        meta: normalized,
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      fail("/admin/permissions", "That permission code already exists.");
    }
    throw error;
  }
  done("/admin/permissions", "Permission saved.", ["/admin/roles"]);
}

export async function deletePermissionAction(formData: FormData) {
  const actor = await requireAdmin();
  if (!confirmed(formData)) fail("/admin/permissions", "Confirm the delete.");
  const id = field(formData, "id");
  const links = await prisma.rolePermission.count({ where: { permissionId: id } });
  if (links > 0) fail("/admin/permissions", "Remove this permission from every role first.");
  await prisma.permission.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "permission.delete", entity: "Permission", entityId: id });
  done("/admin/permissions", "Permission deleted.");
}

export async function saveSettingAction(formData: FormData) {
  const actor = await requirePermission("settings.manage");
  const entries = [
    ["coordinatorEnabled", checked(formData, "coordinatorEnabled") ? "true" : "false"],
    ["supportEmail", field(formData, "supportEmail") || "desk@latchwell.test"],
    ["publicName", field(formData, "publicName") || "Latchwell"],
    ["defaultHomeId", field(formData, "defaultHomeId")],
  ] as const;
  if (!emailOk(entries[1][1])) fail("/admin/settings", "Support email is not valid.");
  for (const [key, value] of entries) {
    await prisma.setting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }
  await writeAudit({
    userId: actor.id,
    action: "settings.update",
    entity: "Setting",
    meta: `coordinatorEnabled=${entries[0][1]}`,
  });
  done("/admin/settings", "Settings saved.", ["/dashboard", "/admin"]);
}

export async function saveBlogAction(formData: FormData) {
  const actor = await requirePermission("blog.manage");
  const id = field(formData, "id");
  const title = field(formData, "title");
  const excerpt = field(formData, "excerpt");
  const content = field(formData, "content");
  const authorName = field(formData, "authorName") || actor.name;
  const published = checked(formData, "published");
  if (title.length < 4 || excerpt.length < 12 || content.length < 40) {
    fail("/admin/blog", "Title, excerpt, and a fuller note are required.");
  }
  if (id) {
    const existing = await prisma.blogPost.findUnique({ where: { id } });
    if (!existing) fail("/admin/blog", "Post not found.");
    await prisma.blogPost.update({
      where: { id },
      data: { title, excerpt, content, authorName, published },
    });
    await writeAudit({ userId: actor.id, action: "blog.update", entity: "BlogPost", entityId: id, meta: title });
    done("/admin/blog", "Note saved.", ["/blog", `/blog/${existing.slug}`]);
  }
  let slug = slugify(title) || "note";
  let n = 2;
  while (await prisma.blogPost.findUnique({ where: { slug } })) {
    slug = `${slugify(title)}-${n++}`;
  }
  const post = await prisma.blogPost.create({
    data: { slug, title, excerpt, content, authorName, published },
  });
  await writeAudit({ userId: actor.id, action: "blog.create", entity: "BlogPost", entityId: post.id, meta: slug });
  done("/admin/blog", "Note published to the desk.", ["/blog"]);
}

export async function deleteBlogAction(formData: FormData) {
  const actor = await requirePermission("blog.manage");
  if (!confirmed(formData)) fail("/admin/blog", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.blogPost.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "blog.delete", entity: "BlogPost", entityId: id });
  done("/admin/blog", "Note deleted.", ["/blog"]);
}

export async function updateContactAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  const status = field(formData, "status");
  if (!["new", "read", "archived"].includes(status)) fail("/admin/contacts", "Choose a status.");
  await prisma.contactMessage.update({ where: { id }, data: { status } });
  await writeAudit({ userId: actor.id, action: "contact.update", entity: "ContactMessage", entityId: id, meta: status });
  done("/admin/contacts", "Message updated.");
}

export async function deleteContactAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) fail("/admin/contacts", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "contact.delete", entity: "ContactMessage", entityId: id });
  done("/admin/contacts", "Message deleted.");
}

export async function saveTestimonialAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  const author = field(formData, "author");
  const role = field(formData, "role");
  const company = field(formData, "company");
  const quote = field(formData, "quote");
  const rating = Number(field(formData, "rating"));
  if (author.length < 2 || quote.length < 12 || rating < 1 || rating > 5) {
    fail("/admin/testimonials", "Author, quote, and a rating from 1 to 5 are required.");
  }
  const data = { author, role, company, quote, rating };
  if (id) {
    await prisma.testimonial.update({ where: { id }, data });
    await writeAudit({ userId: actor.id, action: "testimonial.update", entity: "Testimonial", entityId: id });
  } else {
    const row = await prisma.testimonial.create({ data });
    await writeAudit({ userId: actor.id, action: "testimonial.create", entity: "Testimonial", entityId: row.id });
  }
  done("/admin/testimonials", "Testimonial saved.", ["/"]);
}

export async function deleteTestimonialAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) fail("/admin/testimonials", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.testimonial.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "testimonial.delete", entity: "Testimonial", entityId: id });
  done("/admin/testimonials", "Testimonial deleted.", ["/"]);
}

export async function savePricingAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  const name = field(formData, "name");
  const priceMonthly = Number(field(formData, "priceMonthly"));
  const description = field(formData, "description");
  const features = field(formData, "features");
  const highlighted = checked(formData, "highlighted");
  const sortOrder = Number(field(formData, "sortOrder") || "0");
  if (name.length < 2 || description.length < 8 || !Number.isFinite(priceMonthly) || priceMonthly < 0) {
    fail("/admin/pricing", "Name, description, and a price of zero or more are required.");
  }
  const data = { name, priceMonthly, description, features, highlighted, sortOrder };
  if (id) {
    await prisma.pricingPlan.update({ where: { id }, data });
    await writeAudit({ userId: actor.id, action: "pricing.update", entity: "PricingPlan", entityId: id });
  } else {
    const row = await prisma.pricingPlan.create({ data });
    await writeAudit({ userId: actor.id, action: "pricing.create", entity: "PricingPlan", entityId: row.id });
  }
  done("/admin/pricing", "Plan saved.", ["/pricing"]);
}

export async function deletePricingAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) fail("/admin/pricing", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "pricing.delete", entity: "PricingPlan", entityId: id });
  done("/admin/pricing", "Plan deleted.", ["/pricing"]);
}

export async function saveMediaAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  const filename = field(formData, "filename");
  const mimeType = field(formData, "mimeType") || "image/svg+xml";
  const url = field(formData, "url");
  const alt = field(formData, "alt");
  if (filename.length < 3 || !url.startsWith("/") || alt.length < 3) {
    fail("/admin/media", "Filename, a site path starting with /, and alt text are required.");
  }
  if (id) {
    await prisma.mediaAsset.update({ where: { id }, data: { filename, mimeType, url, alt } });
    await writeAudit({ userId: actor.id, action: "media.update", entity: "MediaAsset", entityId: id });
  } else {
    const row = await prisma.mediaAsset.create({
      data: { filename, mimeType, url, alt, uploadedById: actor.id },
    });
    await writeAudit({ userId: actor.id, action: "media.create", entity: "MediaAsset", entityId: row.id });
  }
  done("/admin/media", "Media record saved.");
}

export async function deleteMediaAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) fail("/admin/media", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.mediaAsset.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "media.delete", entity: "MediaAsset", entityId: id });
  done("/admin/media", "Media record deleted. The file on disk was left in place.");
}

export async function createNotificationAction(formData: FormData) {
  const actor = await requirePermission("notifications.manage");
  const userId = field(formData, "userId");
  const title = field(formData, "title");
  const body = field(formData, "body");
  if (!userId || title.length < 3 || body.length < 3) fail("/admin/notifications", "Choose a person and write the alert.");
  const row = await prisma.notification.create({ data: { userId, title, body } });
  await writeAudit({ userId: actor.id, action: "notification.create", entity: "Notification", entityId: row.id, meta: title });
  done("/admin/notifications", "Alert sent.", ["/notifications"]);
}

export async function markNotificationAction(formData: FormData) {
  const actor = await requirePermission("notifications.manage");
  const id = field(formData, "id");
  const read = checked(formData, "read");
  await prisma.notification.update({ where: { id }, data: { read } });
  await writeAudit({ userId: actor.id, action: "notification.update", entity: "Notification", entityId: id });
  done("/admin/notifications", "Alert updated.");
}

export async function deleteNotificationAction(formData: FormData) {
  const actor = await requirePermission("notifications.manage");
  if (!confirmed(formData)) fail("/admin/notifications", "Confirm the delete.");
  const id = field(formData, "id");
  await prisma.notification.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "notification.delete", entity: "Notification", entityId: id });
  done("/admin/notifications", "Alert deleted.");
}
