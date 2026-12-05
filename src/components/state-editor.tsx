import { Field, SelectField } from "@/components/ui";
import {
  isDeviceKind,
  parseState,
  THERMOSTAT_MODES,
  type LightState,
  type LockState,
  type PlugState,
  type ThermostatState,
} from "@/lib/devices";

export function StateEditor({ kind, stateJson, prefix }: { kind: string; stateJson: string; prefix: string }) {
  if (!isDeviceKind(kind)) return <p className="text-sm text-bad">Unknown device kind.</p>;
  const state = parseState(kind, stateJson);
  if (kind === "lock") {
    const lock = state as LockState;
    return (
      <SelectField label="Lock" name="locked" id={`${prefix}-locked`} defaultValue={lock.locked ? "locked" : "unlocked"}>
        <option value="locked">Locked</option>
        <option value="unlocked">Unlocked</option>
      </SelectField>
    );
  }
  if (kind === "thermostat") {
    const thermo = state as ThermostatState;
    return (
      <>
        <SelectField label="Mode" name="thermoMode" id={`${prefix}-mode`} defaultValue={thermo.mode}>
          {THERMOSTAT_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {mode}
            </option>
          ))}
        </SelectField>
        <Field
          label="Setpoint °C"
          name="setpointC"
          id={`${prefix}-set`}
          type="number"
          defaultValue={String(thermo.setpointC)}
          min={5}
          max={35}
        />
      </>
    );
  }
  const powered = kind === "light" ? (state as LightState).on : (state as PlugState).on;
  return (
    <>
      <SelectField label={kind === "light" ? "Lamp" : "Plug"} name="on" id={`${prefix}-on`} defaultValue={powered ? "yes" : "no"}>
        <option value="yes">On</option>
        <option value="no">Off</option>
      </SelectField>
      {kind === "light" ? (
        <Field
          label="Brightness"
          name="brightness"
          id={`${prefix}-bright`}
          type="number"
          defaultValue={String((state as LightState).brightness)}
          min={0}
          max={100}
        />
      ) : null}
    </>
  );
}

export function TargetFields({ prefix }: { prefix: string }) {
  return (
    <>
      <SelectField label="Power (light or plug)" name="on" id={`${prefix}-on`} defaultValue="no">
        <option value="yes">On</option>
        <option value="no">Off</option>
      </SelectField>
      <Field label="Brightness (light)" name="brightness" id={`${prefix}-bright`} type="number" defaultValue="0" min={0} max={100} />
      <SelectField label="Lock" name="locked" id={`${prefix}-locked`} defaultValue="locked">
        <option value="locked">Locked</option>
        <option value="unlocked">Unlocked</option>
      </SelectField>
      <SelectField label="Thermostat mode" name="thermoMode" id={`${prefix}-mode`} defaultValue="heat">
        {THERMOSTAT_MODES.map((mode) => (
          <option key={mode} value={mode}>
            {mode}
          </option>
        ))}
      </SelectField>
      <Field label="Setpoint °C (thermostat)" name="setpointC" id={`${prefix}-set`} type="number" defaultValue="21" min={5} max={35} />
    </>
  );
}
