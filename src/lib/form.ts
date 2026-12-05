export function field(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export function checked(formData: FormData, key: string) {
  return formData.get(key) === "yes";
}

export function confirmed(formData: FormData) {
  return field(formData, "confirm") === "yes";
}

export function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function safeNextPath(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  return value;
}
