export type LoadKind = "pump" | "fan" | "conveyor" | "crusher" | "mixer" | "compressor" | "hoist" | "winder" | "overhauling";
export interface LoadDef { law: "square" | "constant" | "power" | "drive"; breakaway: number; inertia: number }
/** Illustrative load shapes. `breakaway` = torque at standstill and `inertia` = driven inertia, relative to the motor. */
export const LOADS: Record<LoadKind, LoadDef> = {
  pump: { law: "square", breakaway: 0.15, inertia: 0.4 }, fan: { law: "square", breakaway: 0.1, inertia: 12 }, conveyor: { law: "constant", breakaway: 1.4, inertia: 4 },
  crusher: { law: "constant", breakaway: 1.1, inertia: 15 }, mixer: { law: "constant", breakaway: 1.25, inertia: 1.5 }, compressor: { law: "constant", breakaway: 0.6, inertia: 2 },
  hoist: { law: "constant", breakaway: 1, inertia: 1 }, winder: { law: "power", breakaway: 1, inertia: 5 }, overhauling: { law: "drive", breakaway: 0, inertia: 2 },
};
/** Load torque as a fraction of `level` at relative speed r = n / rated speed. */
export function loadShape(kind: LoadKind, r: number) {
  const d = LOADS[kind], stick = d.breakaway * Math.exp(-Math.abs(r) / 0.03);
  if (d.law === "square") return Math.max(stick, 0.03 + 0.97 * r * r);
  if (d.law === "power") return Math.min(1.6, 1 / Math.max(r, 0.4));
  if (d.law === "drive") return -1;
  return 1 + (d.breakaway - 1) * Math.exp(-Math.abs(r) / 0.03);
}
