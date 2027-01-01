import { describe, expect, it } from "vitest";
import { CALCS } from "../src/ui/pages/Calculators";
/** Expected values worked out by hand from the printed formulas, without the functions of the simulator. */
const WANT: Record<string, { set?: Record<string, number>; out: number[] }[]> = {
  current: [{ out: [157.17] }],
  sync: [{ out: [1500] }, { set: { f: 60, z: 6 }, out: [1200] }],
  slip: [{ out: [1.3333, 0.6667] }, { set: { n: 1500 }, out: [0, 0] }, { set: { n: 0 }, out: [100, 50] }, { set: { n: 1530 }, out: [-2, 1] }],
  torque: [{ out: [580.70] }],
  pmech: [{ out: [89.892] }],
  pin: [{ out: [94.737, 4.7368] }],
  eff: [{ out: [95.037] }],
  pqs: [{ out: [96.440, 54.655, 110.851] }],
  start: [{ out: [1120, 373.33, 672] }],
  acc: [{ out: [850, 0.91168, 60.052] }],
  energy: [{ out: [454736.8, 81852.6] }],
  vfd: [{ out: [1050, 1030.5] }, { set: { f: 50 }, out: [1500, 1480.5] }],
};
describe("calculators", () => {
  it("has a hand-worked case for every calculator", () => expect(CALCS.map((c) => c.id).sort()).toEqual(Object.keys(WANT).sort()));
  for (const c of CALCS) for (const [i, w] of (WANT[c.id] ?? []).entries()) it(`${c.id} ${i + 1}`, () => {
    const v = { ...Object.fromEntries(c.ins.map((x) => [x[0], x[4]])), ...w.set }, got = c.out(v).map((o) => o[2]);
    expect(got.length).toBe(w.out.length); got.forEach((g, k) => expect(Math.abs(g - w.out[k])).toBeLessThanOrEqual(Math.max(1e-9, Math.abs(w.out[k]) * 2e-4)));
  });
});
