import type { Engine } from "../sim/engine";
import { VARIANTS, VariantId, Mount } from "./variants";
/** Example frame sizes for the fictional plate. The shaft height grows with the torque, as in real series. */
const SIZE: [number, number][] = [[60, 132], [130, 160], [250, 180], [330, 200], [420, 225], [620, 280], [1700, 315], [3600, 355], [6500, 400], [9000, 450], [13000, 500], [20000, 560], [32000, 630], [60000, 710]];
export const frameSize = (torque: number) => (SIZE.find(([t]) => torque <= t) ?? [0, 800])[1];
/** Rough mass from the shaft height for teaching, kg. */
export const massOf = (h: number) => Math.round((95 * (h / 160) ** 3) / 5) * 5 + (h > 300 ? 50 : 0);
export function plateValues(e: Engine, v: VariantId, mount: Mount) {
  const m = e.machine, r = m.rated, V = VARIANTS[v], h = frameSize(m.tn);
  return { pn: m.pn / 1000, un: m.un, i: r.i1, f: 50, n: Math.round(r.n), poles: m.poles, pf: r.pf, eff: (r.pshaft / r.pin) * 100, ins: "F", rise: "B", duty: "S1", h, ic: V.ic, im: mount, ip: V.ip, mass: massOf(h), t: m.tn, amb: 40, sleeve: V.sleeve };
}
