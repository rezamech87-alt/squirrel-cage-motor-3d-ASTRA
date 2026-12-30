import type { Machine, Op } from "./machine";
export type Cooling = "IC411" | "IC416" | "IC01" | "IC611" | "IC81W";
export interface CoolState { cooling: Cooling; ambient: number; water: number; blocked: number; fanOff: boolean; waterOff: boolean }
/** Relative heat transfer. Shaft fans follow the speed; separate fans do not. About 15 % remains without any air flow. */
export function coolingFactor(c: CoolState, r: number) {
  const own = 0.15 + 0.85 * Math.min(1.3, Math.abs(r)) ** 0.7;
  const base = c.cooling === "IC416" ? (c.fanOff ? 0.15 : 1) : c.cooling === "IC81W" ? own * (c.waterOff ? 0.2 : 1) : own;
  return Math.max(0.08, base * (1 - 0.8 * c.blocked));
}
/** Two bodies: winding with rotor, and frame. The rated winding rise is a chosen teaching value of 75 K. */
export class Thermal {
  wind = 25; frame = 25; bearing = 25;
  reset(a: number) { this.wind = this.frame = this.bearing = a; }
  static heat = (o: Op) => o.pcu1 + 0.6 * o.pfe + 0.5 * o.pcu2 + 0.5 * o.padd;
  static rest = (o: Op) => 0.4 * o.pfe + 0.5 * o.pcu2 + 0.5 * o.padd + Math.abs(o.pfw) * 0.4;
  coolant(c: CoolState) { return c.cooling === "IC81W" && !c.waterOff ? c.water : c.ambient; }
  steady(m: Machine, o: Op, c: CoolState, r: number, extra = 0) {
    const Q0 = Thermal.heat(m.rated), R0 = Q0 + Thermal.rest(m.rated), kf = R0 / 45, kw = Q0 / 30, q = Thermal.heat(o) + extra, a = this.coolant(c);
    const frame = a + (q + Thermal.rest(o)) / (kf * coolingFactor(c, r)); return { frame, wind: frame + q / kw };
  }
  step(m: Machine, o: Op, c: CoolState, r: number, dt: number, extra = 0, bearingHeat = 0) {
    const Q0 = Thermal.heat(m.rated), R0 = Q0 + Thermal.rest(m.rated), kf = R0 / 45, kw = Q0 / 30, size = (m.pn / 15000) ** 0.25;
    const Cw = kw * 420 * size, Cf = kf * 2400 * size, n = Math.max(1, Math.ceil(dt / 20)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const qc = kw * (this.wind - this.frame), q = Thermal.heat(o) + extra;
      this.wind += ((q - qc) / Cw) * h; this.frame += ((qc + Thermal.rest(o) - kf * coolingFactor(c, r) * (this.frame - this.coolant(c))) / Cf) * h;
      const tb = c.ambient + 0.55 * (this.frame - c.ambient) + 22 * Math.abs(r) + bearingHeat * Math.abs(r); this.bearing += ((tb - this.bearing) / 900) * h;
    }
  }
}
