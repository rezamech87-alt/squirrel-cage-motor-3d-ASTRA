import type { VariantId } from "../data/variants";
import { VARIANTS } from "../data/variants";
import { Config, Control, Engine, Starter } from "./engine";
import { FAULTS, FaultId } from "./faults";
import { LOADS, LoadKind } from "./loads";
import type { CageKind } from "./machine";
export const SCHEMA = "motor-simulator/1.0";
/** Values for coupled simulators (gearbox, fluid coupling, pump …). SI units, speed in 1/min, temperature in °C. */
export interface MotorState {
  schema: typeof SCHEMA; kind: "state"; time_s: number;
  motor: { power_W: number; speed_rpm: number; torque_Nm: number; voltage_V: number; current_A: number; frequency_Hz: number; efficiency: number; temperature_C: number; bearing_C: number; inertia_kgm2: number };
  load: { torque_Nm: number; inertia_kgm2: number }; condition: string; fault: { id: FaultId | null; trip: string | null };
  setup: Setup;
}
export type Setup = { variant: VariantId } & Pick<Config, "pn" | "un" | "poles" | "cage" | "starter" | "f" | "load" | "level" | "mains" | "control" | "ambient" | "fault">;
export function exportState(e: Engine, variant: VariantId): MotorState {
  const o = e.op, c = e.cfg; return {
    schema: SCHEMA, kind: "state", time_s: e.time,
    motor: { power_W: o.pshaft, speed_rpm: e.n, torque_Nm: o.tShaft, voltage_V: e.supply.u, current_A: o.i1, frequency_Hz: e.on ? e.f : 0, efficiency: e.efficiency, temperature_C: e.thermal.wind, bearing_C: e.thermal.bearing, inertia_kgm2: e.machine.j },
    load: { torque_Nm: e.tLoad, inertia_kgm2: e.j - e.machine.j }, condition: e.status, fault: { id: c.fault, trip: e.trip },
    setup: { variant, pn: c.pn, un: c.un, poles: c.poles, cage: c.cage, starter: c.starter, f: c.f, load: c.load, level: c.level, mains: c.mains, control: c.control, ambient: c.ambient, fault: c.fault },
  };
}
const inRange = (x: unknown, a: number, b: number): x is number => typeof x === "number" && Number.isFinite(x) && x >= a && x <= b;
const CAGE: CageKind[] = ["aluminium", "copper", "deepbar", "double"], START: Starter[] = ["dol", "yd", "soft", "vfd"], CTRL: Control[] = ["vf", "sensorless", "closed"];
/** Checks foreign JSON field by field. Unknown versions and values outside the model range are refused with a reason. */
export function importState(text: string): { ok: true; setup: Setup } | { ok: false; error: string } {
  let d: { schema?: unknown; setup?: Record<string, unknown> }; try { d = JSON.parse(text); } catch { return { ok: false, error: "json" }; }
  if (!d || typeof d !== "object" || typeof d.schema !== "string" || !d.schema.startsWith("motor-simulator/1.")) return { ok: false, error: "schema" };
  const s = d.setup; if (!s || typeof s !== "object") return { ok: false, error: "setup" };
  const V = Object.prototype.hasOwnProperty.call(VARIANTS, s.variant as string) ? VARIANTS[s.variant as VariantId] : null;
  const bad = !V ? "variant" : !inRange(s.pn, 7500, 5e6) ? "pn" : !V.volts.includes(s.un as number) ? "un" : ![2, 4, 6, 8, 10, 12].includes(s.poles as number) ? "poles" : !CAGE.includes(s.cage as CageKind) ? "cage" : !START.includes(s.starter as Starter) ? "starter"
    : !inRange(s.f, 5, 87) ? "f" : !Object.prototype.hasOwnProperty.call(LOADS, s.load as string) ? "load" : !inRange(s.level, 0, 3) ? "level" : ![50, 60].includes(s.mains as number) ? "mains" : !CTRL.includes(s.control as Control) ? "control" : !inRange(s.ambient, -40, 80) ? "ambient" : s.fault !== null && !FAULTS.includes(s.fault as FaultId) ? "fault" : null;
  if (bad) return { ok: false, error: bad };
  const q = s as unknown as Setup; return { ok: true, setup: { variant: q.variant, pn: q.pn, un: q.un, poles: q.poles, cage: q.cage, starter: q.starter, f: q.f, load: q.load as LoadKind, level: q.level, mains: q.mains, control: q.control, ambient: q.ambient, fault: q.fault } };
}
