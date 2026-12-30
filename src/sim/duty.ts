import type { Engine } from "./engine";
import { Thermal } from "./thermal";
import { atLoad, solve } from "./machine";
export type Duty = "S1" | "S2" | "S3" | "S4" | "S6";
/** Load pattern of one cycle: [minutes, load, running, starts at the beginning]. */
export const DUTY: Record<Duty, { steps: [number, number, boolean, boolean][]; repeat: boolean }> = {
  S1: { steps: [[10, 1, true, false]], repeat: true }, S2: { steps: [[30, 1.25, true, false], [400, 0, false, false]], repeat: false },
  S3: { steps: [[4, 1.15, true, false], [6, 0, false, false]], repeat: true }, S4: { steps: [[4, 1.1, true, true], [6, 0, false, false]], repeat: true }, S6: { steps: [[4, 1.25, true, false], [6, 0.02, true, false]], repeat: true },
};
/** Winding temperature over time for a duty type, with the thermal model of the current motor. */
export function dutyCurve(e: Engine, d: Duty, minutes = 300) {
  const th = new Thermal(), m = e.machine, D = DUTY[d], off = solve(m, { u: 0, f: 0 }, 0), ops = D.steps.map(([, x, on]) => (on ? atLoad(m, x) : off)), rows: { t: number; W: number; P: number }[] = [], cyc = D.steps.reduce((a, s) => a + s[0], 0);
  th.reset(e.cfg.ambient); const startJ = 0.5 * e.j * ((m.rated.n * Math.PI) / 30) ** 2 * 1.4;
  for (let t = 0; t < minutes; t += 0.5) {
    let x = D.repeat ? t % cyc : t, i = 0; while (i < D.steps.length - 1 && x >= D.steps[i][0]) x -= D.steps[i++][0];
    const s = D.steps[i], heat = s[3] && x < 0.5 ? startJ / 30 : 0; rows.push({ t, W: th.wind, P: s[1] * 100 }); th.step(m, ops[i], e.cool, s[2] ? 1 : 0, 30, heat);
  }
  return rows;
}
