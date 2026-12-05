import type { DeviceKind, SceneMode } from "./devices";

export const COORDINATOR_RULES = ["STAY_HOME_LOCK", "COMFORT_BAND"] as const;

export type PlannedAction = {
  deviceId: string;
  deviceName: string;
  kind: DeviceKind;
  target: Record<string, unknown>;
};

export type RuleView = {
  code: string;
  description: string;
  active: boolean;
};

export type SceneDecision = {
  status: "completed" | "blocked";
  note: string;
  conflicts: string[];
};

type EvaluatorInput = {
  sceneName: string;
  mode: SceneMode;
  actions: PlannedAction[];
};

type Evaluator = (input: EvaluatorInput) => string[];

function unlocks(target: Record<string, unknown>) {
  return target.locked === false;
}

const evaluators: Record<string, Evaluator> = {
  STAY_HOME_LOCK({ sceneName, mode, actions }) {
    if (mode !== "away") return [];
    const names = actions
      .filter((action) => action.kind === "lock" && unlocks(action.target))
      .map((action) => action.deviceName);
    if (names.length === 0) return [];
    return [
      `Away scene "${sceneName}" would unlock ${names.join(", ")}. STAY_HOME_LOCK is active, so the coordinator refused the run and left every device as it is.`,
    ];
  },
  COMFORT_BAND({ actions }) {
    const conflicts: string[] = [];
    for (const action of actions) {
      if (action.kind !== "thermostat") continue;
      const setpoint = action.target.setpointC;
      if (typeof setpoint !== "number" || !Number.isFinite(setpoint) || setpoint < 16 || setpoint > 26) {
        conflicts.push(
          `${action.deviceName} target ${String(setpoint)}°C is outside the 16–26°C band required by COMFORT_BAND.`,
        );
      }
    }
    return conflicts;
  },
};

export function parseTarget(raw: string): Record<string, unknown> {
  try {
    const value = JSON.parse(raw) as unknown;
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  } catch {
    return {};
  }
  return {};
}

export function decideScene(input: {
  sceneName: string;
  mode: SceneMode;
  actions: PlannedAction[];
  rules: RuleView[];
  coordinatorEnabled: boolean;
}): SceneDecision {
  if (!input.coordinatorEnabled) {
    return {
      status: "completed",
      conflicts: [],
      note: `Coordinator is off (coordinatorEnabled=false). "${input.sceneName}" wrote ${input.actions.length} device target(s) without rule checks.`,
    };
  }

  const conflicts: string[] = [];
  const skipped: string[] = [];
  for (const rule of input.rules) {
    if (!rule.active) continue;
    const evaluate = evaluators[rule.code];
    if (!evaluate) {
      skipped.push(rule.code);
      continue;
    }
    conflicts.push(...evaluate({ sceneName: input.sceneName, mode: input.mode, actions: input.actions }));
  }

  const skipNote = skipped.length ? ` Active rules with no check were ignored: ${skipped.join(", ")}.` : "";

  if (conflicts.length > 0) {
    return {
      status: "blocked",
      conflicts,
      note: `${conflicts.join(" ")}${skipNote}`,
    };
  }

  return {
    status: "completed",
    conflicts: [],
    note: `Scene "${input.sceneName}" completed. ${input.actions.length} device target(s) were written.${skipNote}`,
  };
}
