import { TAU } from "./machine";

export const RT3 = Math.sqrt(3);
export const ohm = (u: number, r: number) => ({ i: u / r, p: (u * u) / r });
export const energyKWh = (pW: number, hours: number) => (pW * hours) / 1000;
export const peak = (rms: number) => rms * Math.SQRT2;
export const phaseValue = (rms: number, wt: number, phase = 0) => peak(rms) * Math.sin(wt - (phase * TAU) / 3);
export function lineAndPhase(uLine: number, zPhase: number, conn: "star" | "delta") {
  const uPh = conn === "star" ? uLine / RT3 : uLine, iPh = uPh / zPhase, iLine = conn === "star" ? iPh : iPh * RT3;
  return { uLine, uPh, iPh, iLine, s: RT3 * uLine * iLine };
}
export function powers(uLine: number, iLine: number, pf: number) {
  const s = RT3 * uLine * iLine;
  return { s, p: s * pf, q: s * Math.sqrt(1 - pf * pf), phi: Math.acos(pf) };
}
export const lineCurrent = (pShaft: number, uLine: number, pf: number, eta: number) => pShaft / (RT3 * uLine * pf * eta);

/** Two-level PWM line voltage over one period (sine-triangle, modulation m, carrier ratio r), plus its fundamental. */
export function pwm(udc: number, m: number, ratio: number, n = 4800) {
  const tri = (x: number) => { const y = (x * ratio) % 1; return 4 * Math.abs(y - 0.5) - 1; };
  const u: number[] = [];
  let sq = 0, a1 = 0, b1 = 0;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n, c = tri(x);
    const leg = (ph: number) => (m * Math.sin(TAU * x - (ph * TAU) / 3) > c ? 1 : 0);
    const v = udc * (leg(0) - leg(1));
    u.push(v); sq += v * v; a1 += v * Math.cos(TAU * x); b1 += v * Math.sin(TAU * x);
  }
  const c1 = Math.hypot(a1, b1) * (2 / n), phase = Math.atan2(a1, b1);
  return { u, rms: Math.sqrt(sq / n), rms1: c1 / Math.SQRT2, phase };
}
/** Pole numbers whose synchronous speed at frequency f comes closest to a wanted speed. */
export const polesFor = (n: number, f: number) =>
  [2, 4, 6, 8, 10, 12].map((p) => ({ poles: p, ns: (120 * f) / p, fNeeded: (n * p) / 120 })).sort((a, b) => Math.abs(a.ns - n) - Math.abs(b.ns - n));
