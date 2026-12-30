import { FN, RT3, TAU } from "./machine";
import { CoolState, coolingFactor } from "./thermal";
/** Ideal six-pulse rectifier output for a line voltage `u` (RMS); x in periods of the grid. */
export const rectified = (u: number, x: number) => { let m = 0; for (let k = 0; k < 6; k++) m = Math.max(m, Math.sin(TAU * x + (k * TAU) / 6)); return m * u * Math.SQRT2; };
/** Mean of the six-pulse output, 3√2/π · U. */
export const dcMean = (u: number) => ((3 * Math.SQRT2) / Math.PI) * u;
/** Phase voltage of a converter with `cells` series-connected cells per phase, relative to its peak (2·cells + 1 steps). */
export function multilevel(cells: number, x: number) { const v = Math.sin(TAU * x) * cells; return Math.round(v) / cells; }
/** Share of the stepped wave that is not the fundamental (RMS ratio). */
export function distortion(cells: number, n = 2400) {
  let a = 0, sq = 0; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n, v = multilevel(cells, x); a += v * Math.sin(TAU * x); sq += v * v; }
  const c = (2 * a) / n, rms = Math.sqrt(sq / n); return Math.sqrt(Math.max(0, rms * rms - (c * c) / 2)) / (c / Math.SQRT2);
}
/** Continuous torque limits over frequency, relative to rated torque. */
export function envelope(f: number, cool: CoolState, breakdown: number) {
  const r = f / FN, flux = Math.min(1, 1 / r), heat = Math.min(1, Math.sqrt(coolingFactor(cool, r))), pull = (breakdown * flux * flux) / 1.3;
  return { ideal: flux, thermal: Math.min(flux, heat, pull), short: Math.min(1.5 * flux, pull), power: Math.min(flux, heat, pull) * r };
}
export type Mode = "vf" | "sensorless" | "closed";
/** Conceptual speed answer to a load step at t = 0.2 s, in percent of the set speed. Shapes only, no drive data. */
export function response(mode: Mode, t: number, slip: number) {
  if (t < 0.2) return 100; const x = t - 0.2, s = slip * 100;
  if (mode === "vf") return 100 - s * (1 - Math.exp(-x / 0.08));
  return mode === "sensorless" ? 100 - s * (0.7 * (x / 0.05) * Math.exp(1 - x / 0.05) + 0.12 * (1 - Math.exp(-x / 0.1))) : 100 - s * 0.35 * (x / 0.02) * Math.exp(1 - x / 0.02);
}
export const lineCurrentAt = (p: number, u: number, eta: number, pf: number) => p / (RT3 * u * eta * pf);
