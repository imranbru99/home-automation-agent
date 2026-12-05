"use server";

import bcrypt from "bcryptjs";
import { writeAudit } from "@/lib/audit";
import { field } from "@/lib/form";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { done, fail } from "@/lib/redirects";

export async function updateProfile(formData: FormData) {
  const user = await requireUser();
  const name = field(formData, "name");
  const title = field(formData, "title");
  const bio = field(formData, "bio");
  if (name.length < 2) fail("/profile", "Name needs at least 2 characters.");
  await prisma.user.update({ where: { id: user.id }, data: { name, title, bio } });
  await writeAudit({ userId: user.id, action: "user.profile", entity: "User", entityId: user.id });
  done("/profile", "Profile saved.");
}

export async function updatePassword(formData: FormData) {
  const user = await requireUser();
  const current = field(formData, "current");
  const next = field(formData, "next");
  const confirm = field(formData, "confirm");
  const matches = await bcrypt.compare(current, user.passwordHash);
  if (!matches) fail("/profile", "Current password does not match.");
  if (next.length < 8 || next !== confirm) fail("/profile", "New password must be at least 8 characters and match the confirmation.");
  const passwordHash = await bcrypt.hash(next, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await writeAudit({ userId: user.id, action: "user.password", entity: "User", entityId: user.id });
  done("/profile", "Password updated.");
}

export async function updateAlerts(formData: FormData) {
  const user = await requireUser();
  const notifyOnRun = formData.get("notifyOnRun") === "yes";
  await prisma.user.update({ where: { id: user.id }, data: { notifyOnRun } });
  await writeAudit({ userId: user.id, action: "user.alerts", entity: "User", entityId: user.id, meta: String(notifyOnRun) });
  done("/settings", notifyOnRun ? "Scene alerts are on." : "Scene alerts are off.");
}

export async function markNotificationRead(formData: FormData) {
  const user = await requireUser();
  const id = field(formData, "id");
  await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { read: true } });
  done("/notifications", "Marked read.", ["/dashboard"]);
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  done("/notifications", "All alerts marked read.", ["/dashboard"]);
}
