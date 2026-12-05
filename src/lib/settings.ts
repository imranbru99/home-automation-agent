import { prisma } from "./prisma";

export async function getSetting(key: string, fallback: string) {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function coordinatorEnabled() {
  return (await getSetting("coordinatorEnabled", "true")) !== "false";
}
