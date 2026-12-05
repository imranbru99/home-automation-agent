import { decideScene, type PlannedAction, type RuleView } from "../src/lib/coordinator";

const frontDoor: PlannedAction = {
  deviceId: "lock-1",
  deviceName: "Front door",
  kind: "lock",
  target: { locked: false },
};

const frontDoorLocked: PlannedAction = { ...frontDoor, target: { locked: true } };

const hall: PlannedAction = {
  deviceId: "thermo-1",
  deviceName: "Hall thermostat",
  kind: "thermostat",
  target: { mode: "heat", setpointC: 18 },
};

const hallCold: PlannedAction = { ...hall, target: { mode: "heat", setpointC: 10 } };

const stayHome: RuleView = {
  code: "STAY_HOME_LOCK",
  description: "Away scenes cannot unlock a lock.",
  active: true,
};

const comfort: RuleView = {
  code: "COMFORT_BAND",
  description: "Thermostat targets stay between 16 and 26°C.",
  active: true,
};

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`FAIL ${message}`);
    process.exitCode = 1;
  } else {
    console.log(`ok ${message}`);
  }
}

const blockedAway = decideScene({
  sceneName: "Leave for the train",
  mode: "away",
  actions: [frontDoor, hall],
  rules: [stayHome, comfort],
  coordinatorEnabled: true,
});
assert(blockedAway.status === "blocked", "away unlock is blocked while STAY_HOME_LOCK is active");
assert(blockedAway.note.includes("Front door"), "blocked note names the lock");
assert(blockedAway.note.includes("STAY_HOME_LOCK"), "blocked note names the rule");

const inactive = decideScene({
  sceneName: "Leave for the train",
  mode: "away",
  actions: [frontDoor],
  rules: [{ ...stayHome, active: false }],
  coordinatorEnabled: true,
});
assert(inactive.status === "completed", "inactive lock rule does not block");

const sleep = decideScene({
  sceneName: "Lights for sleep",
  mode: "sleep",
  actions: [frontDoorLocked, hall],
  rules: [stayHome, comfort],
  coordinatorEnabled: true,
});
assert(sleep.status === "completed", "sleep scene with a locked door completes");

const awayLocked = decideScene({
  sceneName: "Leave for the train",
  mode: "away",
  actions: [frontDoorLocked],
  rules: [stayHome],
  coordinatorEnabled: true,
});
assert(awayLocked.status === "completed", "away scene that keeps the lock engaged completes");

const homeUnlock = decideScene({
  sceneName: "Evening in",
  mode: "home",
  actions: [frontDoor],
  rules: [stayHome],
  coordinatorEnabled: true,
});
assert(homeUnlock.status === "completed", "home mode is outside the stay-home lock rule");

const cold = decideScene({
  sceneName: "Lights for sleep",
  mode: "sleep",
  actions: [hallCold],
  rules: [comfort],
  coordinatorEnabled: true,
});
assert(cold.status === "blocked", "setpoint outside 16–26°C is blocked by COMFORT_BAND");

const disabled = decideScene({
  sceneName: "Leave for the train",
  mode: "away",
  actions: [frontDoor],
  rules: [stayHome],
  coordinatorEnabled: false,
});
assert(disabled.status === "completed", "coordinatorEnabled=false skips the lock rule");
assert(disabled.note.includes("coordinatorEnabled=false"), "disabled note names the flag");

const unknown = decideScene({
  sceneName: "Evening in",
  mode: "home",
  actions: [frontDoorLocked],
  rules: [{ code: "GUEST_NOTE", description: "A reminder only.", active: true }],
  coordinatorEnabled: true,
});
assert(unknown.status === "completed", "unknown active codes do not block");
assert(unknown.note.includes("GUEST_NOTE"), "unknown codes are named in the note");

if (process.exitCode) {
  console.error("Coordinator checks failed.");
  process.exit(process.exitCode);
}
console.log("Coordinator checks passed.");
