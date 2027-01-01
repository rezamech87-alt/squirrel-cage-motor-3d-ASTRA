/**
 * Design check of the drawn 15 kW, 4-pole motor: do the dimensions in scene/dims.ts carry the rated values?
 * Textbook sums with the real dimensions. Limits marked `assumed` are usual textbook ranges that were not read in a standard.
 */
import { BORE, BRG, CORE_RO, GAP, L, SHAFT_CORE, SLOT_D } from "../scene/dims";
import { Machine, TAU, keyPoints, omega } from "./machine";
import { ROTOR_BARS, STATOR_SLOTS, slotRule } from "./winding";
const MU0 = 4e-7 * Math.PI, KFE = 0.96, IRON = 7650, CU = 8900, AL = 2700, CAST = 7200, STEEL = 7850, E = 206e9, G = 9.81;
const m = (units: number) => units / 10; // 1 drawing unit = 100 mm
export const WINDING = { conductors: 23, fill: 0.7, wide: 0.54, rho: 2.1e-8 }; // conductors per slot, copper share of the drawn bundle, slot width share, ohm m at about 75 °C
export const windingFactor = (q: number) => Math.sin(Math.PI / 6) / (q * Math.sin(Math.PI / 6 / q)); // full pitch, 60 degree belts
export const gapRule = (pn: number) => 0.18 + 0.006 * pn ** 0.4; // mm, for four and more poles
export function electromagnetic(M: Machine) {
  const p = 2, Q = STATOR_SLOTS[4], r = m(BORE[4]), l = m(L), d = m(SLOT_D[4]), ro = m(CORE_RO), g = m(GAP), q = Q / 12, kw = windingFactor(q), N = (Q * WINDING.conductors) / 6;
  const tau = (Math.PI * 2 * r) / 4, e = M.rated.e * Math.sqrt(3), flux = e / (4.44 * 50 * N * kw), bGap = (flux * Math.PI) / (2 * tau * l);
  const neck = r + 0.0045, tooth = ((TAU * neck) / Q) * (1 - WINDING.wide), bTooth = (bGap * (TAU * r)) / Q / (tooth * KFE), bYoke = flux / 2 / ((ro - r - d) * l * KFE);
  const i = M.rated.i1 / Math.sqrt(3), rMid = r + 0.0068 + (d - 0.008) / 2, bundle = (d - 0.008) * ((TAU * rMid) / Q) * (WINDING.wide - 0.08), copper = (bundle * WINDING.fill) / WINDING.conductors;
  const turn = 2 * (l + 1.2 * ((TAU * rMid) / 4) + 0.03), r1 = (WINDING.rho * N * turn) / copper;
  const kc = 1.3, sat = 1.5, mmf = (bGap * g * kc * sat) / MU0, im = ((mmf * p * Math.PI) / (3 * Math.SQRT2 * N * kw)) * Math.sqrt(3);
  return { N, kw, flux, bGap, bTooth, bYoke, load: (Q * WINDING.conductors * i) / (TAU * r), j: i / copper / 1e6, r1, r1Model: M.r1 * 3, im, imModel: keyPoints(M, { u: M.un, f: 50 }).noLoad.i1, gap: g * 1000, gapRule: gapRule(M.pn), slots: [Q, ROTOR_BARS[4]], slotsOk: slotRule(Q, ROTOR_BARS[4], 4), copperMass: 3 * N * turn * copper * CU, shear: M.tn / (2 * Math.PI * r * r * l) };
}
/** Masses from the drawn volumes, kg, and the inertia of the rotor, kg m2. */
export function masses(M: Machine) {
  const em = electromagnetic(M), r = m(BORE[4]), l = m(L), ro = m(CORE_RO), rr = r - m(GAP), d = m(SLOT_D[4]), rs = m(SHAFT_CORE), ring = (a: number, b: number, w: number) => Math.PI * (b * b - a * a) * w;
  const stator = (ring(r, ro, l) - ring(r + 0.0045, r + d, l) * WINDING.wide) * IRON * KFE;
  const bars = ring(rr - 0.0196, rr - 0.0049, l) * 0.44, rings = 2 * ring(rr - 0.026, rr - 0.003, 0.014), rotorIron = (ring(rs, rr, l) - bars) * IRON * KFE, shaftMass = Math.PI * 0.027 ** 2 * 0.55 * STEEL;
  const rm = rr - 0.0125, jBars = (bars + rings) * AL * rm * rm, jIron = 0.5 * Math.PI * (rr ** 4 - rs ** 4) * l * IRON * KFE - bars * IRON * KFE * rm * rm, jShaft = 0.5 * shaftMass * 0.027 ** 2;
  const rotor = rotorIron + (bars + rings) * AL + shaftMass;
  const ribs = 35 * 0.0175 * 0.0036 * 0.322, frame = (ring(0.125, 0.138, 0.343) + ribs + 4 * 0.0033 * 0.042 + 2 * (ring(0.026, 0.117, 0.011) + ring(0.05, 0.063, 0.034) + ring(0.117, 0.138, 0.016)) + 0.0022) * CAST;
  return { stator, copper: em.copperMass, rotor, frame, bearings: 2 * 0.84, small: 8, total: stator + em.copperMass + rotor + frame + 1.7 + 8, j: jIron + jBars + jShaft };
}
/** Shaft and drive-end bearing under a radial force F (N) at the middle of the shaft end. */
export const BEARING = { C: 55300, C0: 31500 }; // N, size 6309
export function mechanical(M: Machine, F: number, hours = 20000) {
  const a = (2 * BRG.at) / 10, b = 0.257 - BRG.at / 10, w = masses(M).rotor * G, I = (Math.PI * 0.057 ** 4) / 64, n = M.rated.n;
  const k = (76.8 * E * I) / a ** 3, sag = w / k, critical = (60 / TAU) * Math.sqrt((G / sag) * 1.27);
  const RA = w / 2 + (F * (a + b)) / a, RB = Math.abs(w / 2 - (F * b) / a), P = Math.max(RA, 1), life = (1e6 / (60 * n)) * (BEARING.C / P) ** 3;
  const allowed = ((BEARING.C / ((60 * n * hours) / 1e6) ** (1 / 3) - w / 2) * a) / (a + b), W3 = (Math.PI * 0.042 ** 3) / 32, tb = keyPoints(M, { u: M.un, f: 50 }).breakdown.t;
  const bending = (F * 0.055) / W3, torsion = M.tn / (2 * W3), peak = tb / (2 * W3), key = (2 * M.tn) / 0.042 / (0.0033 * (0.09 - 0.012));
  return { span: a, arm: b, RA, RB, life, allowed, bending, torsion, peak, equivalent: Math.hypot(bending, Math.sqrt(3) * torsion), key, sag, critical, surface: omega(n) * 0.08 };
}
