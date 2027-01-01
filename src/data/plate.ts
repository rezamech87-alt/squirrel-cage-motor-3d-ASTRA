import type { Engine } from "../sim/engine";
import { VARIANTS, VariantId, Mount } from "./variants";
/** Example frame sizes for the fictional plate. The shaft height grows with the torque, as in real series. */
const SIZE: [number, number][] = [[55, 132], [100, 160], [145, 180], [200, 200], [295, 225], [360, 250], [590, 280], [1700, 315], [3600, 355], [6500, 400], [12000, 450], [18000, 500], [33000, 560], [50000, 630], [80000, 710]];
export const frameSize = (torque: number) => (SIZE.find(([t]) => torque <= t) ?? [0, 800])[1];
/** Rough mass from the shaft height, kg: power law between published motors (data/reference.ts). */
const MASS: [number, number][] = [[160, 145], [280, 683], [450, 4657], [560, 8357]];
export function massOf(h: number) {
  const k = h < 280 ? 0 : h < 450 ? 1 : 2, [a, ma] = MASS[k], [b, mb] = MASS[k + 1];
  return Math.round((ma * (h / a) ** (Math.log(mb / ma) / Math.log(b / a))) / 5) * 5;
}
export function plateValues(e: Engine, v: VariantId, mount: Mount) {
  const m = e.machine, r = m.rated, V = VARIANTS[v], h = frameSize(m.tn);
  return { pn: m.pn / 1000, un: m.un, i: r.i1, f: 50, n: Math.round(r.n), poles: m.poles, pf: r.pf, eff: (r.pshaft / r.pin) * 100, ins: "F", rise: "B", duty: "S1", h, ic: V.ic, im: mount, ip: V.ip, mass: massOf(h), t: m.tn, amb: 40, sleeve: V.sleeve };
}
