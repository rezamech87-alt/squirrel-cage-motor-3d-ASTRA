import { TAU } from "./machine";

export type Phase = 0 | 1 | 2; // U, V, W
export interface Winding { slots: number; poles: number; q: number; pitch: number; side: { phase: Phase; sign: 1 | -1 }[] }
export const STATOR_SLOTS: Record<number, number> = { 2: 36, 4: 36, 6: 36, 8: 48, 10: 60, 12: 72 };
export const ROTOR_BARS: Record<number, number> = { 2: 28, 4: 28, 6: 26, 8: 44, 10: 44, 12: 56 };
/** Rule of thumb: an even bar count whose difference from the stator slots stays away from combinations that hum or stick. */
export function slotRule(qs: number, qr: number, poles: number) {
  const d = Math.abs(qs - qr); return qr % 2 === 0 && d > 2 && Math.abs(d - poles) > 2;
}

/** Integer-slot, full-pitch, three-phase winding. Belt order U+ W- V+ U- W+ V- in steps of 60 electrical degrees. */
export function makeWinding(slots: number, poles: number): Winding {
  const q = slots / (poles * 3);
  if (!Number.isInteger(q)) throw new Error("slots must be a multiple of 3 x poles");
  const belts: [Phase, 1 | -1][] = [[0, 1], [2, -1], [1, 1], [0, -1], [2, 1], [1, -1]];
  return { slots, poles, q, pitch: slots / poles, side: Array.from({ length: slots }, (_, k) => { const [phase, sign] = belts[Math.floor(k / q) % 6]; return { phase, sign }; }) };
}
/** Instantaneous phase current relative to its peak; the phases are displaced by 120 electrical degrees. */
export const phaseCurrent = (p: Phase, wt: number) => Math.cos(wt - (p * TAU) / 3);
export const slotCurrent = (w: Winding, k: number, wt: number) => w.side[k].sign * phaseCurrent(w.side[k].phase, wt);

/**
 * Harmonic `h` (number of pole pairs) of the radial field that the slot currents drive across the air gap.
 * Field is B(a) = amp * cos(h * (a - angle)), positive outwards, with slot k at angle a = k * 2 pi / slots.
 * Ampere's law gives dB/da = -K(a) for currents towards the viewer.
 */
export function fieldHarmonic(w: Winding, wt: number, h: number) {
  let re = 0, im = 0;
  for (let k = 0; k < w.slots; k++) { const i = slotCurrent(w, k, wt), a = (h * k * TAU) / w.slots; re += i * Math.cos(a); im += i * Math.sin(a); }
  // K = re cos + im sin; B = -(re sin - im cos) / h
  const c = im / h, s = -re / h;
  return { amp: (2 * Math.hypot(c, s)) / w.slots, angle: Math.atan2(s, c) / h };
}
