import { expect, it } from "vitest";
import { POWERS, VARIANTS, VOLTS, VariantId, valid } from "../src/data/variants";
import { Engine } from "../src/sim/engine";
it.each(Object.keys(VARIANTS) as VariantId[])("variant %s: its preset is allowed and runs", (v) => {
  const V = VARIANTS[v], p = V.preset; expect(valid(v, p.un!, p.pn! / 1000)).toBe(true);
  const e = new Engine({ ...p, cooling: V.cooling }); e.settle(); expect(e.status).toBe("running"); expect(e.thermal.wind).toBeLessThan(130);
  expect(VOLTS.some((u) => POWERS.some((k) => !valid(v, u, k)))).toBe(true);
});
it("flagship: 400 kW, 6 kV, two poles", () => { const e = new Engine({ ...VARIANTS.C.preset }); e.settle(); expect(e.ns).toBe(3000); expect(e.machine.rated.n).toBeGreaterThan(2960); expect(e.machine.rated.i1).toBeGreaterThan(40); expect(e.machine.rated.i1).toBeLessThan(52); });
import { bearingFrequencies, expansion } from "../src/sim/bearing";
import { dcMean, distortion, envelope, multilevel, rectified, response } from "../src/sim/drive";
import { DUTY, Duty, dutyCurve } from "../src/sim/duty";
it("converter waveforms", () => { expect(dcMean(400)).toBeCloseTo(540.2, 1); let s = 0; for (let i = 0; i < 3000; i++) s += rectified(400, i / 3000); expect(s / 3000).toBeCloseTo(dcMean(400), 0); expect(distortion(9)).toBeLessThan(distortion(2)); expect(new Set(Array.from({ length: 4000 }, (_, i) => multilevel(3, i / 4000))).size - 1).toBeLessThanOrEqual(7); });
it("torque envelope: constant torque, then constant power", () => { const c = { cooling: "IC416" as const, ambient: 25, water: 25, blocked: 0, fanOff: false, waterOff: false }; expect(envelope(20, c, 2.8).thermal).toBeCloseTo(1, 6); expect(envelope(70, c, 2.8).power).toBeCloseTo(1, 6); expect(envelope(10, { ...c, cooling: "IC411" }, 2.8).thermal).toBeLessThan(0.8); });
it("control methods: only V/f keeps the slip error", () => { expect(response("vf", 5, 0.02)).toBeCloseTo(98, 3); expect(response("closed", 5, 0.02)).toBeCloseTo(100, 3); expect(response("sensorless", 5, 0.02)).toBeGreaterThan(99.5); });
it("vector control holds the set speed in the simulation", () => { const e = new Engine({ starter: "vfd", control: "closed", f: 40, load: "conveyor", level: 1 }); e.settle(); expect(e.n).toBeGreaterThan(1197); expect(e.n).toBeLessThan(1203); });
it.each(Object.keys(DUTY) as Duty[])("duty %s stays finite and warms up", (d) => { const r = dutyCurve(new Engine(), d); expect(r.every((x) => Number.isFinite(x.W))).toBe(true); expect(Math.max(...r.map((x) => x.W))).toBeGreaterThan(50); expect(Math.max(...r.map((x) => x.W))).toBeLessThan(180); });
it("bearing frequencies add up", () => { const f = bearingFrequencies(25); expect(f.bpfo + f.bpfi).toBeCloseTo(8 * 25, 9); expect(f.bpfo / 25).toBeCloseTo(3.037, 2); expect(f.bpfi / 25).toBeCloseTo(4.963, 2); expect(f.ftf * 8).toBeCloseTo(f.bpfo, 9); expect(expansion(1, 100) * 1000).toBeCloseTo(1.15, 6); });
