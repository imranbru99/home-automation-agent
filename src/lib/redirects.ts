import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export function done(path: string, notice: string, extra: string[] = []): never {
  revalidatePath(path);
  for (const item of extra) revalidatePath(item);
  const join = path.includes("?") ? "&" : "?";
  redirect(`${path}${join}notice=${encodeURIComponent(notice)}`);
}

export function fail(path: string, error: string): never {
  const join = path.includes("?") ? "&" : "?";
  redirect(`${path}${join}error=${encodeURIComponent(error)}`);
}
