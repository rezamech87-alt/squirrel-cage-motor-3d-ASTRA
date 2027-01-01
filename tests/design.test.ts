import { describe, expect, it } from "vitest";
import { REFERENCES } from "../src/data/reference";
import { massOf } from "../src/data/plate";
import { BORE, BRG, FOOT, GAP, H } from "../src/scene/dims";
import { electromagnetic, gapRule, masses, mechanical } from "../src/sim/design";
import { DEFAULT_SPEC, POLES, atLoad, keyPoints, makeMachine } from "../src/sim/machine";
import { ROTOR_BARS, STATOR_SLOTS, slotRule } from "../src/sim/winding";
const M = makeMachine(DEFAULT_SPEC);
describe("against published motors", () => {
  it.each(REFERENCES)("$source", (R) => {
    const q = makeMachine({ pn: R.pn, un: R.un, poles: 4, cage: "aluminium" }), s = { u: R.un, f: 50 }, k = keyPoints(q, s), o = q.rated, e = (x: number) => { const a = atLoad(q, x); return a.pshaft / a.pin; };
    expect(Math.abs(o.n - R.n)).toBeLessThan(2); expect(Math.abs(o.i1 / R.i - 1)).toBeLessThan(0.02); expect(Math.abs(o.pf - R.pf)).toBeLessThan(0.01);
    expect(Math.abs(R.pn / o.pin - R.eta)).toBeLessThan(0.002); expect(Math.abs(e(0.75) - R.eta75)).toBeLessThan(0.005); expect(Math.abs(e(0.5) - R.eta50)).toBeLessThan(0.005);
    expect(Math.abs(k.locked.i1 / o.i1 / R.ist - 1)).toBeLessThan(0.03); expect(Math.abs(k.locked.t / q.tn / R.tst - 1)).toBeLessThan(0.05); expect(Math.abs(k.breakdown.tShaft / q.tn / R.tb - 1)).toBeLessThan(0.05);
    if (R.j) expect(q.j).toBeCloseTo(R.j, 6); expect(Math.abs(massOf(R.frame) / R.mass - 1)).toBeLessThan(0.02);
  });
});
describe("drawn motor", () => {
  it("has the mounting dimensions of frame 160L", () => {
    expect(H).toBeCloseTo(1.6, 9); expect(2 * FOOT.x).toBeCloseTo(2.54, 9); expect(FOOT.front - FOOT.rear).toBeCloseTo(2.54, 9); expect(FOOT.shoulder - FOOT.front).toBeCloseTo(1.08, 9);
    expect(BRG.ri * 200).toBeCloseTo(45); expect(BRG.ro * 200).toBeCloseTo(100); expect(BRG.w * 100).toBeCloseTo(25);
  });
  it("carries its rated values with the drawn dimensions", () => {
    const e = electromagnetic(M), w = masses(M), k = mechanical(M, 1000);
    expect(e.bGap).toBeGreaterThan(0.7); expect(e.bGap).toBeLessThan(0.9); expect(e.bTooth).toBeLessThan(1.9); expect(e.bYoke).toBeLessThan(1.7); expect(e.j / 1e0).toBeLessThan(6);
    expect(Math.abs(e.r1 / e.r1Model - 1)).toBeLessThan(0.25); expect(Math.abs(e.im / e.imModel - 1)).toBeLessThan(0.25); expect(Math.abs(w.total / 145 - 1)).toBeLessThan(0.25); expect(Math.abs(w.j / 0.1138 - 1)).toBeLessThan(0.25);
    expect(k.sag).toBeLessThan(0.1 * GAP / 10); expect(k.critical).toBeGreaterThan(1.3 * 1500); expect(k.equivalent).toBeLessThan(60e6);
  });
  it("bearing life falls with the cube of the load", () => { const q = (F: number) => mechanical(M, F); expect(q(1000).life / q(3000).life).toBeCloseTo((q(3000).RA / q(1000).RA) ** 3, 6); expect(q(q(0).allowed).life).toBeCloseTo(20000, 0); });
  it("air gap follows the size", () => { expect(GAP * 100).toBeCloseTo(0.5, 9); expect(Math.abs(gapRule(15000) - GAP * 100)).toBeLessThan(0.06); });
  it.each(POLES)("%i poles: quiet slot combination", (p) => { expect(slotRule(STATOR_SLOTS[p], ROTOR_BARS[p], p)).toBe(true); expect(BORE[p]).toBeGreaterThan(0.5); });
  it("the slot rule rejects bad combinations", () => { expect(slotRule(36, 36, 4)).toBe(false); expect(slotRule(36, 33, 6)).toBe(false); expect(slotRule(36, 32, 4)).toBe(false); });
});
