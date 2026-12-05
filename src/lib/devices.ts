export const DEVICE_KINDS = ["light", "lock", "thermostat", "plug"] as const;
export type DeviceKind = (typeof DEVICE_KINDS)[number];

export const SCENE_MODES = ["home", "away", "sleep"] as const;
export type SceneMode = (typeof SCENE_MODES)[number];

export const THERMOSTAT_MODES = ["off", "heat", "cool", "auto"] as const;

export const KIND_LABEL: Record<DeviceKind, string> = {
  light: "Light",
  lock: "Lock",
  thermostat: "Thermostat",
  plug: "Plug",
};

export const MODE_LABEL: Record<SceneMode, string> = {
  home: "Home",
  away: "Away",
  sleep: "Sleep",
};

export type LightState = { on: boolean; brightness: number };
export type LockState = { locked: boolean };
export type ThermostatState = { mode: string; setpointC: number };
export type PlugState = { on: boolean };
export type DeviceState = LightState | LockState | ThermostatState | PlugState;

export function isDeviceKind(value: string): value is DeviceKind {
  return (DEVICE_KINDS as readonly string[]).includes(value);
}

export function isSceneMode(value: string): value is SceneMode {
  return (SCENE_MODES as readonly string[]).includes(value);
}

export function defaultState(kind: DeviceKind): DeviceState {
  switch (kind) {
    case "light":
      return { on: false, brightness: 40 };
    case "lock":
      return { locked: true };
    case "thermostat":
      return { mode: "heat", setpointC: 21 };
    case "plug":
      return { on: false };
  }
}

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeState(kind: DeviceKind, value: Record<string, unknown>): DeviceState {
  if (kind === "light") {
    return {
      on: value.on === true || value.on === "yes",
      brightness: clampNumber(value.brightness, 0, 100, 0),
    };
  }
  if (kind === "lock") {
    return { locked: value.locked !== false && value.locked !== "unlocked" };
  }
  if (kind === "thermostat") {
    const mode =
      typeof value.mode === "string" && (THERMOSTAT_MODES as readonly string[]).includes(value.mode)
        ? value.mode
        : "heat";
    return { mode, setpointC: clampNumber(value.setpointC, 5, 35, 21) };
  }
  return { on: value.on === true || value.on === "yes" };
}

export function parseState(kind: DeviceKind, raw: string): DeviceState {
  try {
    const value = JSON.parse(raw) as unknown;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return normalizeState(kind, value as Record<string, unknown>);
    }
  } catch {
    // fall through to the kind default
  }
  return defaultState(kind);
}

export function stateFromForm(kind: DeviceKind, formData: FormData): DeviceState {
  if (kind === "light") {
    return normalizeState(kind, {
      on: formData.get("on") === "yes",
      brightness: Number(formData.get("brightness")),
    });
  }
  if (kind === "lock") {
    return { locked: formData.get("locked") !== "unlocked" };
  }
  if (kind === "thermostat") {
    return normalizeState(kind, {
      mode: String(formData.get("thermoMode") ?? "heat"),
      setpointC: Number(formData.get("setpointC")),
    });
  }
  return { on: formData.get("on") === "yes" };
}

export function describeState(kind: string, raw: string) {
  if (!isDeviceKind(kind)) return raw;
  const state = parseState(kind, raw);
  if (kind === "light") {
    const light = state as LightState;
    return light.on ? `On · ${light.brightness}%` : `Off · ${light.brightness}%`;
  }
  if (kind === "lock") return (state as LockState).locked ? "Locked" : "Unlocked";
  if (kind === "thermostat") {
    const thermo = state as ThermostatState;
    return `${thermo.mode} · ${thermo.setpointC}°C`;
  }
  return (state as PlugState).on ? "Powered" : "Off";
}

export function prettyJson(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function mergeState(kind: DeviceKind, currentRaw: string, targetRaw: string) {
  const current = parseState(kind, currentRaw) as unknown as Record<string, unknown>;
  let target: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(targetRaw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      target = parsed as Record<string, unknown>;
    }
  } catch {
    target = {};
  }
  return JSON.stringify(normalizeState(kind, { ...current, ...target }));
}
