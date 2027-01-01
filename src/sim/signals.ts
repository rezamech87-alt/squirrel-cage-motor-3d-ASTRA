import { bearingFrequencies } from "./bearing";
import { Config, Engine } from "./engine";
import type { FaultId } from "./faults";
import { TAU } from "./machine";
/** All signals here are synthetic: sums of sine waves with chosen teaching amplitudes plus reproducible noise. */
export interface Line { f: number; a: number; id: string }
/** Vibration velocity components in mm/s (peak) at the drive-end bearing. */
export function vibrationLines(e: Engine): Line[] {
  const fr = e.n / 60, r = e.n / e.machine.rated.n, F = e.cfg.fault, b = bearingFrequencies(fr), sf = e.on ? 2 * e.op.f2 : 0; if (fr < 0.5) return [];
  const g = r * r, out: Line[] = [{ f: fr, a: (F === "unbalance" ? 6.5 : F === "misalign" ? 2 : 0.8) * g, id: "1×" }, { f: 2 * fr, a: (F === "misalign" ? 4.8 : 0.3) * g, id: "2×" }, { f: 3 * fr, a: (F === "misalign" ? 1.4 : 0.12) * g, id: "3×" }];
  if (e.on) out.push({ f: 2 * e.f, a: F === "turnFault" || F === "imbalance" ? 2.4 : F === "phaseLoss" ? 4 : 0.25, id: "2·f" });
  if (F === "bearing") out.push(...[1, 2, 3].flatMap((k) => [{ f: k * b.bpfo, a: 2.6 / k, id: k === 1 ? "BPFO" : k + "×BPFO" }, { f: k * b.bpfo - fr, a: 0.7 / k, id: "" }, { f: k * b.bpfo + fr, a: 0.7 / k, id: "" }]));
  if (F === "bearingCurrent") out.push(...[1, 2, 3].map((k) => ({ f: k * b.bpfi, a: 1.8 / k, id: k === 1 ? "BPFI" : k + "×BPFI" })));
  if (F === "brokenBar" && sf > 0) out.push({ f: fr - sf, a: 0.9 * Math.min(1.2, e.op.t / e.machine.tn), id: "" }, { f: fr + sf, a: 0.9 * Math.min(1.2, e.op.t / e.machine.tn), id: "" });
  return out;
}
export const noiseLevel = (F: FaultId | null) => (F === "lube" ? 1.6 : F === "bearing" ? 0.5 : F === "bearingCurrent" ? 0.6 : 0.12);
/** Reproducible noise, so that pictures and tests stay the same. */
export function noise(seed = 7) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1; }
export function sampled(lines: Line[], fs: number, N: number, level = 0) {
  const r = noise(), x = new Float64Array(N); for (let i = 0; i < N; i++) { let v = level * r(); for (let k = 0; k < lines.length; k++) v += lines[k].a * Math.sin((TAU * lines[k].f * i) / fs + k * 1.7); x[i] = v; } return x;
}
export const rms = (x: ArrayLike<number>) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length); };
/** Amplitude spectrum: Hann window, radix-2 FFT. N must be a power of two. Returns N/2 amplitudes with spacing fs/N. */
export function spectrum(x: ArrayLike<number>) {
  const N = x.length, re = new Float64Array(N), im = new Float64Array(N), bits = Math.log2(N); if (!Number.isInteger(bits)) throw new Error("length must be a power of two");
  for (let i = 0; i < N; i++) { let j = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) j |= 1 << (bits - 1 - b); re[j] = x[i] * (0.5 - 0.5 * Math.cos((TAU * i) / N)); }
  for (let L = 2; L <= N; L <<= 1) for (let s = 0; s < N; s += L) for (let k = 0; k < L / 2; k++) {
    const a = (-TAU * k) / L, c = Math.cos(a), d = Math.sin(a), p = s + k, q = p + L / 2, tr = re[q] * c - im[q] * d, ti = re[q] * d + im[q] * c; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
  }
  return Array.from({ length: N / 2 }, (_, i) => (4 * Math.hypot(re[i], im[i])) / N);
}
/** Stator current for signature analysis: supply frequency and the sidebands (1 ± 2s)·f of a damaged cage. */
export function currentLines(e: Engine): Line[] {
  if (!e.on || e.op.i1 <= 0) return []; const f = e.f, d = 2 * e.op.f2, load = Math.max(0, Math.min(1.3, e.op.t / e.machine.tn)), a = e.cfg.fault === "brokenBar" ? 0.028 * load : 0.0014;
  return [{ f, a: 1, id: "f" }, { f: f - d, a, id: "(1−2s)f" }, { f: f + d, a: a * 0.8, id: "(1+2s)f" }];
}
export const vibrationRms = (e: Engine) => Math.sqrt(vibrationLines(e).reduce((s, l) => s + (l.a * l.a) / 2, 0) + (e.n > 30 ? noiseLevel(e.cfg.fault) ** 2 / 3 : 0));

export interface Effect { i: number; t: number; n: number; w: number; b: number; v: number; trip: string | null }
/** Configuration in which a fault can happen at all. */
export const NEEDS: Partial<Record<FaultId, { variant?: "B" | "E"; cfg: Partial<Config> }>> = {
  fanLoss: { variant: "B", cfg: { cooling: "IC416" } }, water: { variant: "E", cfg: { cooling: "IC81W" } }, encoder: { cfg: { starter: "vfd", control: "closed" } }, driveLimit: { cfg: { starter: "vfd" } }, blockedFan: { cfg: { cooling: "IC411" } },
};
function after(cfg: Partial<Config>, fault: FaultId | null): Effect {
  const e = new Engine({ ...cfg, fault: null }); e.settle(); if (fault) e.configure({ fault }); let i = e.iLine, t = e.op.t, n = e.n, v = vibrationRms(e);
  for (let k = 0; k < 420; k++) { e.step(0.05, k < 60 ? 1 : 1500); if (!e.on) break; i = e.iLine; t = e.op.t; n = e.n; v = vibrationRms(e); }
  return { i: i / e.machine.rated.i1, t: t / e.machine.tn, n, w: e.thermal.wind, b: e.thermal.bearing, v, trip: e.trip };
}
/** Healthy motor and motor with the fault, both run until they settle or stop. */
export const compareFault = (cfg: Partial<Config>, fault: FaultId) => ({ before: after(cfg, null), now: after(cfg, fault) });
