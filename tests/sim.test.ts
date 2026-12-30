import { describe, expect, it } from "vitest";
import { annualEnergy, inputPower, lossesOf, ratedCurrent, torqueOf } from "../src/sim/calc";
import { Engine, Starter, simulateStart } from "../src/sim/engine";
import { FAULTS } from "../src/sim/faults";
import { LOADS, LoadKind, loadShape } from "../src/sim/loads";
import { CageKind, FN, POLES, atLoad, curve, keyPoints, makeMachine, rotorFrequency, slipOf, solve, syncSpeed } from "../src/sim/machine";

describe("required numerical examples", () => {
  it("A synchronous speed", () => { expect([2, 4, 6, 8, 10, 12].map((p) => syncSpeed(50, p))).toEqual([3000, 1500, 1000, 750, 600, 500]); });
  it("B slip", () => expect(slipOf(1500, 1470)).toBeCloseTo(0.02, 9));
  it("C rotor frequency", () => expect(rotorFrequency(0.02, 50)).toBeCloseTo(1, 9));
  it("D LV current", () => expect(ratedCurrent(15000, 400, 0.91, 0.84)).toBeCloseTo(28.32, 2));
  it("E torque", () => expect(torqueOf(15000, 1470)).toBeCloseTo(97.44, 2));
  it("F MV current", () => expect(ratedCurrent(400e3, 6000, 0.96, 0.88)).toBeCloseTo(45.56, 2));
  it("G LV comparison", () => expect(ratedCurrent(400e3, 400, 0.96, 0.88)).toBeCloseTo(683.42, 1));
  it("H MV speed and torque", () => { expect(slipOf(syncSpeed(50, 2), 2980)).toBeCloseTo(0.00667, 5); expect(torqueOf(400e3, 2980)).toBeCloseTo(1282, 0); });
  it("I VFD speed", () => expect(syncSpeed(40, 4)).toBe(1200));
  it("J energy balance", () => { expect(inputPower(400e3, 0.96) / 1000).toBeCloseTo(416.67, 2); expect(lossesOf(400e3, 0.96) / 1000).toBeCloseTo(16.67, 2); expect(annualEnergy(400e3, 0.96, 1)).toBeCloseTo(416.67, 2); });
});
const SPECS: [number, number][] = [[7500, 400], [15000, 400], [90e3, 400], [400e3, 690], [400e3, 6000], [1e6, 6000], [5e6, 11000]];
describe.each(SPECS)("motor %i W at %i V", (pn, un) => {
  it.each(POLES)("%i poles: plausible and consistent", (poles) => {
    const m = makeMachine({ pn, un, poles, cage: "aluminium" }), k = keyPoints(m, { u: un, f: FN }), o = m.rated, x = (a: number) => a / m.tn;
    expect(o.pshaft / pn).toBeCloseTo(1, 5); const eta = o.pshaft / o.pin; expect(eta).toBeGreaterThan(0.8); expect(eta).toBeLessThan(0.985); expect(o.pf).toBeGreaterThan(0.6); expect(o.pf).toBeLessThan(0.95);
    expect(k.locked.i1 / o.i1).toBeGreaterThan(3.5); expect(k.locked.i1 / o.i1).toBeLessThan(8.5); expect(x(k.locked.t)).toBeGreaterThan(0.5); expect(x(k.breakdown.t)).toBeGreaterThan(1.6); expect(x(k.breakdown.t)).toBeLessThan(4);
    expect(k.pullUp.t).toBeLessThanOrEqual(k.locked.t); expect(k.genBreakdown.t).toBeLessThan(0); expect(ratedCurrent(pn, un, eta, o.pf) / o.i1).toBeCloseTo(1, 6);
    for (const q of [...curve(m, { u: un, f: FN }, 0, 1.4, 60), solve(m, { u: un, f: 50, neg: 0.05 }, o.n), solve(m, { u: un, f: 50, open: true }, o.n)]) {
      for (const v of Object.values(q)) expect(Number.isFinite(v)).toBe(true);
      expect(Math.abs(q.pin - q.pcu1 - q.pfe - q.pcu2 - q.pfw - q.padd - q.pshaft)).toBeLessThan(1e-6 * pn);
    }
  });
});
describe("induction principle", () => {
  const m = makeMachine({ pn: 15000, un: 400, poles: 4, cage: "aluminium" }), s = { u: 400, f: 50 };
  it("gives no induction torque exactly at synchronous speed and no NaN", () => { const o = solve(m, s, 1500); expect(o.i2).toBe(0); expect(Math.abs(o.t)).toBeLessThan(0.01 * m.tn); });
  it("rotor loss is slip times air-gap power, apart from the illustrative harmonic", () => { const o = m.rated; expect(o.pcu2 / (o.s * o.pag)).toBeGreaterThan(0.9); expect(o.pcu2 / (o.s * o.pag)).toBeLessThan(1.15); });
  it("feeds power back above synchronous speed", () => { const o = solve(m, s, 1545); expect(o.t).toBeLessThan(0); expect(o.pin).toBeLessThan(0); });
  it("torque follows the square of the voltage", () => expect(solve(m, { u: 200, f: 50 }, 700).t / solve(m, s, 700).t).toBeCloseTo(0.25, 6));
  it("slip rises with load", () => { expect(atLoad(m, 0.25).s).toBeLessThan(atLoad(m, 1).s); expect(atLoad(m, 0.25).pf).toBeLessThan(atLoad(m, 1).pf); });
  it("cage designs rank as taught", () => {
    const k = (c: CageKind) => { const q = makeMachine({ pn: 15000, un: 400, poles: 4, cage: c }), p = keyPoints(q, s); return { start: p.locked.t / q.tn, s: q.rated.s, i: p.locked.i1 / q.rated.i1, eta: q.rated.pshaft / q.rated.pin }; };
    const a = k("aluminium"), c = k("copper"), d = k("deepbar"), b = k("double");
    expect(c.s).toBeLessThan(a.s); expect(c.eta).toBeGreaterThan(a.eta); expect(c.start).toBeLessThan(a.start); expect(d.start).toBeGreaterThan(a.start); expect(b.start).toBeGreaterThan(d.start);
  });
});
describe("starting", () => {
  const base = { load: "pump" as LoadKind, level: 0.8 }, r = Object.fromEntries((["dol", "yd", "soft", "vfd"] as Starter[]).map((x) => [x, simulateStart({ ...base, starter: x })]));
  it("all four methods reach speed with a pump", () => { for (const x of Object.values(r)) expect(x.started).toBe(true); });
  it("star gives one third of line current and torque at standstill", () => { const at = (starter: Starter) => { const e = new Engine({ starter }); e.hold(true); e.start(); return e; }, d = at("dol"), y = at("yd"); expect(y.iLine / d.iLine).toBeCloseTo(1 / 3, 6); expect(y.op.t / d.op.t).toBeCloseTo(1 / 3, 6); });
  it("soft starter lowers the peak, the drive lowers it most", () => { expect(r.soft.iMax).toBeLessThan(r.dol.iMax); expect(r.vfd.iMax).toBeLessThan(1.6); expect(r.vfd.rotorHeat).toBeLessThan(0.4 * r.dol.rotorHeat); });
  it("star-delta cannot start a loaded conveyor", () => expect(simulateStart({ starter: "yd", load: "conveyor", level: 1 }, 11).rows.at(-1)!.n).toBeLessThan(750));
  it("refuses star-delta for medium voltage", () => expect(new Engine({ un: 6000, pn: 400e3, poles: 2, starter: "yd" }).cfg.starter).toBe("dol"));
  it("starts the 400 kW 6 kV two-pole motor", () => { const x = simulateStart({ pn: 400e3, un: 6000, poles: 2 }); expect(x.started).toBe(true); });
});
describe("drive", () => {
  it("follows the frequency with slip", () => { const e = new Engine({ starter: "vfd", f: 40 }); e.settle(); expect(e.ns).toBeCloseTo(1200, 5); expect(e.n).toBeLessThan(1200); expect(e.n).toBeGreaterThan(1150); });
  it("keeps the flux at low frequency and weakens it above base speed", () => { const a = new Engine({ starter: "vfd", f: 10, load: "conveyor", level: 0.8 }); a.settle(); expect(a.op.flux).toBeGreaterThan(0.75); const b = new Engine({ starter: "vfd", f: 80, level: 0.3 }); b.settle(); expect(b.op.flux).toBeLessThan(0.7); });
  it("holds the current limit", () => { const e = new Engine({ starter: "vfd", load: "conveyor", level: 0.8, vfdRamp: 1 }); e.start(); let i = 0; for (let k = 0; k < 400; k++) { e.step(0.02); i = Math.max(i, e.op.i1); } expect(i / e.machine.rated.i1).toBeLessThan(1.75); expect(e.n).toBeGreaterThan(1400); });
});
describe("loads, heat and faults", () => {
  it("load laws", () => { expect(loadShape("pump", 0.5)).toBeCloseTo(0.2725, 3); expect(loadShape("conveyor", 0.5)).toBeCloseTo(1, 3); expect(loadShape("conveyor", 0)).toBeCloseTo(1.4, 6); expect(loadShape("winder", 0.8)).toBeCloseTo(1.25, 6); for (const k of Object.keys(LOADS)) expect(Number.isFinite(loadShape(k as LoadKind, 0))).toBe(true); });
  const steady = (p: object) => { const e = new Engine({ load: "conveyor", level: 0.95, ...p }); e.settle(); return e.thermal.steady(e.machine, e.op, e.cool, e.n / e.machine.rated.n).wind; };
  it("separate fan helps at low speed only", () => { const s = { starter: "vfd", f: 10 }; expect(steady({ ...s, cooling: "IC411" })).toBeGreaterThan(steady({ ...s, cooling: "IC416" }) + 20); expect(Math.abs(steady({ cooling: "IC411" }) - steady({ cooling: "IC416" }))).toBeLessThan(3); });
  it("water cooling follows the water temperature", () => expect(steady({ cooling: "IC81W", water: 35 }) - steady({ cooling: "IC81W", water: 20 })).toBeCloseTo(15, 0));
  it("heating approaches the steady value and trips when far too hot", () => { const e = new Engine({ load: "conveyor", level: 0.9 }); e.start(); for (let i = 0; i < 900; i++) e.step(0.02, 2000); expect(e.thermal.wind).toBeCloseTo(steady({ level: 0.9 }), 0); const h = new Engine({ load: "conveyor", level: 1, fault: "locked" }); h.start(); for (let i = 0; i < 600 && h.on; i++) h.step(0.02, 300); expect(h.trip).toBe("heat"); });
  it("every fault stays finite and phase loss raises the current", () => {
    for (const f of FAULTS) { const e = new Engine({ load: "conveyor", level: 0.7, starter: f === "encoder" || f === "driveLimit" ? "vfd" : "dol", control: f === "encoder" ? "closed" : "vf" }); e.settle(); const i0 = e.op.i1; e.configure({ fault: f }); for (let i = 0; i < 60; i++) e.step(0.02, 20); for (const v of [e.n, e.op.i1, e.thermal.wind, e.thermal.bearing, e.iLine]) expect(Number.isFinite(v)).toBe(true); if (f === "phaseLoss") expect(e.op.i1).toBeGreaterThan(1.2 * i0); }
  });
  it("cannot start on two phases", () => { const e = new Engine({ load: "conveyor", level: 0.5, fault: "phaseLoss" }); e.start(); for (let i = 0; i < 100; i++) e.step(0.02); expect(e.n).toBeLessThan(100); });
  it("resets", () => { const e = new Engine(); e.settle(); e.reset(); expect([e.n, e.on, e.time, e.thermal.wind]).toEqual([0, false, 0, 25]); });
  it("result does not depend on the frame rate", () => { const a = new Engine(), b = new Engine(); a.start(); b.start(); for (let i = 0; i < 60; i++) a.step(1 / 60); for (let i = 0; i < 20; i++) b.step(1 / 20); expect(a.n / b.n).toBeCloseTo(1, 2); });
});
