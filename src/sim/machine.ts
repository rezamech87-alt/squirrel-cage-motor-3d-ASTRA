/**
 * Steady-state squirrel-cage induction machine: single-phase equivalent circuit in star-equivalent values.
 * The circuit is fitted to four published motors; values between them are training values. Equations and limits: INDUCTION_MOTOR_MODEL.md.
 */
export const TAU = Math.PI * 2, RT3 = Math.sqrt(3);
export const POLES = [2, 4, 6, 8, 10, 12] as const;
export const FN = 50;
/** Rotor designs that are compared qualitatively. */
export type CageKind = "aluminium" | "copper" | "deepbar" | "double";
export interface Spec { pn: number; un: number; poles: number; cage: CageKind } // W, V line RMS
export const DEFAULT_SPEC: Spec = { pn: 15000, un: 400, poles: 4, cage: "aluminium" };

export const syncSpeed = (f: number, poles: number) => (120 * f) / poles;
export const slipOf = (ns: number, n: number) => (ns === 0 ? 0 : (ns - n) / ns);
export const rotorFrequency = (s: number, f: number) => Math.abs(s) * f;
export const omega = (n: number) => (TAU * n) / 60;

/** Fault effects on the circuit. `neg` is the negative-sequence share of the voltage; `open` one lost phase. */
export interface Supply { u: number; f: number; neg?: number; open?: boolean }
export interface Machine {
  spec: Spec; pn: number; un: number; poles: number;
  r1: number; x1: number; xm: number; rfe: number; // ohm at 50 Hz
  r2Run: number; r2Lock: number; x2Run: number; x2Lock: number; // referred to the stator
  harm: number; iStart: number; pfw: number; kAdd: number; j: number; nMax: number;
  rated: Op; tn: number;
}
export interface Op {
  n: number; ns: number; s: number; f2: number;
  i1: number; i2: number; im: number; e: number; flux: number;
  pf: number; pin: number; q: number; sva: number;
  pcu1: number; pfe: number; pag: number; pcu2: number; pconv: number; pfw: number; padd: number; pshaft: number;
  t: number; tShaft: number; phi2: number; // phi2 = lag of the rotor current
}
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const XM: Record<number, number> = { 2: 1.2, 4: 1, 6: 0.8, 8: 0.66, 10: 0.57, 12: 0.5 };
const NMAX: Record<number, number> = { 2: 4500, 4: 3000, 6: 2400, 8: 2000, 10: 1700, 12: 1500 };
/** Running resistance, locked resistance and locked leakage of each cage relative to the cast aluminium cage. */
const CAGE: Record<CageKind, [number, number, number]> = { aluminium: [1, 1, 1], copper: [0.68, 0.72, 1], deepbar: [0.95, 1.4, 0.9], double: [1.1, 2, 1.12] };

/**
 * Circuit values of four published 4-pole motors, found by fitting this model to their data sheets (data/reference.ts, tool: tools/fit.ts).
 * Inertia: 15 kW from a comparable 160 motor, the two large ones from the data sheet, 90 kW estimated.
 * Impedances are relative to un^2 / (pn / 0.78); friction and additional losses to the rated power; inertia in kg m2. Between the points values follow power laws.
 */
const FIT = [
  { pn: 15e3, r1: 0.02117, x1: 0.05739, xm: 2.722, rfe: 54.63, r2Run: 0.02175, r2Lock: 0.0284, x2Run: 0.1519, x2Lock: 0.06503, pfw: 0.01538, add: 0.001949, harm: 0.2, j: 0.1138 },
  { pn: 90e3, r1: 0.01396, x1: 0.07816, xm: 3.767, rfe: 75.01, r2Run: 0.01102, r2Lock: 0.03759, x2Run: 0.1861, x2Lock: 0.07024, pfw: 0.004059, add: 0.004889, harm: 0.15, j: 1.3 },
  { pn: 1.25e6, r1: 0.007536, x1: 0.1619, xm: 3.015, rfe: 94.81, r2Run: 0.00696, r2Lock: 0.02165, x2Run: 0.08293, x2Lock: 0.03843, pfw: 0.006535, add: 0.01189, harm: 0.1, j: 22 },
  { pn: 5e6, r1: 0.0045, x1: 0.1846, xm: 4.644, rfe: 150, r2Run: 0.01069, r2Lock: 0.02222, x2Run: 0.1029, x2Lock: 0.0344, pfw: 0.004509, add: 0.009129, harm: 0.08, j: 88 },
];
type FitKey = Exclude<keyof (typeof FIT)[number], "pn">;
function fitted(k: FitKey, pn: number) {
  const i = pn < FIT[1].pn ? 0 : pn < FIT[2].pn ? 1 : 2, a = FIT[i], b = FIT[i + 1];
  return a[k] * (b[k] / a[k]) ** (Math.log(pn / a.pn) / Math.log(b.pn / a.pn));
}
export function makeMachine(spec: Spec): Machine {
  const { pn, un, poles, cage } = spec, z = (un * un) / (pn / 0.78), q = (k: FitKey) => fitted(k, pn);
  const [kr, kl, kx] = CAGE[cage], ns = syncSpeed(FN, poles), tb = pn / omega(ns);
  const m = {
    spec, pn, un, poles, r1: q("r1") * z, x1: q("x1") * z, xm: q("xm") * XM[poles] * z, rfe: q("rfe") * z,
    r2Run: q("r2Run") * kr * z, r2Lock: q("r2Lock") * kl * z, x2Run: q("x2Run") * z, x2Lock: q("x2Lock") * kx * z,
    harm: q("harm") * tb, iStart: (6 * pn) / 0.78 / (RT3 * un),
    pfw: pn * q("pfw") * (poles === 2 ? 1.7 : poles === 4 ? 1 : (4 / poles) ** 0.5), kAdd: 0, nMax: pn > 4e5 ? ns * 1.2 : NMAX[poles], j: q("j") * (poles / 4) ** 1.5,
  } as Machine;
  // Additional losses follow the square of the current. The rated speed is a result, not an input.
  const pAdd = q("add") * pn, iGuess = pn / (RT3 * un * 0.8); m.kAdd = pAdd / iGuess ** 2;
  let lo = ns * 0.85, hi = ns;
  for (let i = 0; i < 60; i++) { const n = (lo + hi) / 2; if (solve(m, { u: un, f: FN }, n).pshaft > pn) lo = n; else hi = n; }
  m.rated = solve(m, { u: un, f: FN }, (lo + hi) / 2); m.tn = m.rated.tShaft; m.rated.flux = 1;
  return m;
}
/** Bearing friction (constant part) and fan and air friction (square of speed). */
export function lossTorque(m: Machine, n: number) {
  const wn = omega(syncSpeed(FN, m.poles)), r = omega(n) / wn;
  return (m.pfw / wn) * (0.3 * Math.tanh(n / 5) + 0.7 * r * Math.abs(r));
}
/** Rotor and magnetising admittance seen from the air gap at slip s. Written so that slip zero needs no division. */
function branch(m: Machine, f: number, s: number) {
  const k = f / FN, f2 = rotorFrequency(s, f), d = Math.min(1, Math.sqrt(f2 / FN) * Math.min(1, f2 / 8));
  const r2 = lerp(m.r2Run, m.r2Lock, d), x2 = lerp(m.x2Run, m.x2Lock, d) * k, den = r2 * r2 + (s * x2) ** 2;
  const gr = (s * r2) / den, br = (-s * s * x2) / den, g = gr + 1 / m.rfe, b = br - 1 / (m.xm * k), y2 = g * g + b * b;
  return { gr, br, y2, phi2: Math.atan2(Math.abs(s) * x2, r2), r: m.r1 + g / y2, x: m.x1 * k - b / y2 };
}
const ZERO = { ns: 0, s: 0, f2: 0, i1: 0, i2: 0, im: 0, e: 0, flux: 0, pf: 0, pin: 0, q: 0, sva: 0, pcu1: 0, pfe: 0, pag: 0, pcu2: 0, pconv: 0, padd: 0, t: 0, phi2: 0 };

export function solve(m: Machine, sup: Supply, n: number): Op {
  const tf = lossTorque(m, n), w = omega(n), pfw = tf * w;
  if (!(sup.u > 0) || !(sup.f > 0)) return { ...ZERO, n, pfw, pshaft: -pfw, tShaft: -tf };
  const ns = syncSpeed(sup.f, m.poles), s = slipOf(ns, n), ws = omega(ns), P = branch(m, sup.f, s), v = sup.u / RT3;
  const two = sup.open || (sup.neg ?? 0) > 0, N = two ? branch(m, sup.f, 2 - s) : null;
  // One phase lost: positive and negative sequence circuits lie in series across the remaining line voltage.
  const i1p = sup.open ? sup.u / Math.hypot(P.r + N!.r, P.x + N!.x) : v / Math.hypot(P.r, P.x);
  const i1n = sup.open ? i1p : N ? (v * sup.neg!) / Math.hypot(N.r, N.x) : 0;
  const e = i1p / Math.sqrt(P.y2), en = N ? i1n / Math.sqrt(N.y2) : 0, i2 = e * Math.hypot(P.gr, P.br), i1 = Math.hypot(i1p, i1n);
  const pagP = 3 * e * e * P.gr, pagN = N ? 3 * en * en * N.gr : 0;
  const s7 = 1 - 7 * (1 - s), t7 = (m.harm * (i1p / m.iStart) ** 2 * 2) / (s7 / 0.35 + 0.35 / (s7 || 1e-9));
  const t = (pagP - pagN) / ws + t7, pconv = t * w, pcu1 = 3 * i1 * i1 * m.r1, pfe = (3 * (e * e + en * en)) / m.rfe, pag = pagP + pagN;
  const pin = pcu1 + pfe + pag, x = (3 * i1p * i1p * P.x) + (N ? 3 * i1n * i1n * N.x : 0), sva = Math.hypot(pin, x);
  // Additional losses rise with current squared and frequency. They act as a braking torque, so that they appear once in the balance.
  const padd = m.kAdd * i1 * i1 * (sup.f / FN) * Math.min(1, Math.abs(w) / ws), ta = w > 0.01 ? padd / Math.max(w, 0.2 * ws) : 0, pa = ta * w;
  return {
    n, ns, s, f2: rotorFrequency(s, sup.f), i1, i2, im: e / ((m.xm * sup.f) / FN), e, flux: e / sup.f / (m.rated ? m.rated.e / FN : e / sup.f),
    pf: sva ? pin / sva : 0, pin, q: x, sva, pcu1, pfe, pag, pcu2: pag - pconv, pconv, pfw, padd: pa, pshaft: pconv - pfw - pa, t, tShaft: t - tf - ta, phi2: P.phi2,
  };
}
export interface KeyPoints { locked: Op; pullUp: Op; breakdown: Op; noLoad: Op; genBreakdown: Op }
export function curve(m: Machine, sup: Supply, from = 0, to = 1, points = 160) {
  const ns = syncSpeed(sup.f, m.poles); return Array.from({ length: points + 1 }, (_, i) => solve(m, sup, ns * (from + ((to - from) * i) / points)));
}
export function keyPoints(m: Machine, sup: Supply): KeyPoints {
  const c = curve(m, sup, 0, 1, 800), breakdown = c.reduce((a, b) => (b.tShaft > a.tShaft && b.s < 0.6 ? b : a), c[320]);
  const pullUp = c.filter((p) => p.n <= breakdown.n).reduce((a, b) => (b.t < a.t ? b : a));
  let lo = breakdown.n, hi = breakdown.ns;
  for (let i = 0; i < 50; i++) { const n = (lo + hi) / 2; if (solve(m, sup, n).tShaft > 0) lo = n; else hi = n; }
  return { locked: c[0], pullUp, breakdown, noLoad: solve(m, sup, lo), genBreakdown: curve(m, sup, 1, 1.6, 600).reduce((a, b) => (b.t < a.t ? b : a)) };
}
/** Steady speed at a given fraction of rated load torque, for the curves over load. */
export function atLoad(m: Machine, x: number, sup: Supply = { u: m.un, f: FN }) {
  let lo = syncSpeed(sup.f, m.poles) * 0.85, hi = syncSpeed(sup.f, m.poles);
  for (let i = 0; i < 50; i++) { const n = (lo + hi) / 2; if (solve(m, sup, n).tShaft > x * m.tn) lo = n; else hi = n; }
  return solve(m, sup, (lo + hi) / 2);
}
