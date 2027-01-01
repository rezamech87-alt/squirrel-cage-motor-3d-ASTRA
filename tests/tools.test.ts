import { describe, expect, it } from "vitest";
import { COMPONENTS } from "../src/data/components";
import { FAULT_INFO } from "../src/data/faults";
import { EMPTY, FIELDS, INQ_SCHEMA, checkOffer, csvCell, makeOffers, parseInquiry, toCsv } from "../src/data/inquiry";
import { OLD, RFIELDS, alternatives } from "../src/data/retrofit";
import { Engine } from "../src/sim/engine";
import { FAULTS } from "../src/sim/faults";
import { exportState, importState } from "../src/sim/interface";
import { NEEDS, compareFault, currentLines, rms, sampled, spectrum, vibrationLines, vibrationRms } from "../src/sim/signals";
const settled = (c: ConstructorParameters<typeof Engine>[0]) => { const e = new Engine({ ...c, fault: null }); e.settle(); if (c?.fault) e.configure({ fault: c.fault }); return e; };
const peakNear = (s: number[], f: number, df: number) => Math.max(...s.slice(Math.round(f / df) - 1, Math.round(f / df) + 2));
describe("synthetic signals", () => {
  it("spectrum finds amplitude and frequency of a sine", () => { const s = spectrum(sampled([{ f: 50, a: 3, id: "" }], 1024, 1024)); expect(s[50]).toBeCloseTo(3, 6); expect(s[200]).toBeLessThan(1e-6); });
  it("RMS of the samples equals the calculated RMS", () => { const e = settled({ fault: "unbalance" }); expect(rms(sampled(vibrationLines(e), 2048, 2048 * 8))).toBeCloseTo(vibrationRms(e), 1); });
  it("imbalance shows at 1×, misalignment at 2×", () => { const at = (fault: "unbalance" | "misalign") => { const e = settled({ fault }), s = spectrum(sampled(vibrationLines(e), 2048, 2048)), fr = e.n / 60; return [peakNear(s, fr, 1), peakNear(s, 2 * fr, 1)]; }; const [u1, u2] = at("unbalance"), [m1, m2] = at("misalign"); expect(u1).toBeGreaterThan(5 * u2); expect(m2).toBeGreaterThan(1.5 * m1); });
  it("broken bar sidebands sit at (1 ± 2s) f and need load", () => { const e = settled({ fault: "brokenBar", level: 1 }), l = currentLines(e); expect(l[1].f).toBeCloseTo(50 * (1 - 2 * e.op.s), 6); expect(l[1].a).toBeGreaterThan(10 * currentLines(settled({ level: 1 }))[1].a); expect(currentLines(settled({ fault: "brokenBar", level: 0.1 }))[1].a).toBeLessThan(l[1].a / 2); });
});
describe("faults", () => {
  it("all 22 are described with an existing part", () => { expect(Object.keys(FAULT_INFO).sort()).toEqual([...FAULTS].sort()); for (const f of FAULTS) { expect(COMPONENTS[FAULT_INFO[f].part], f).toBeDefined(); for (const k of ["name", "cause", "see", "react", "look"] as const) for (const s of FAULT_INFO[f][k]) expect(s.length).toBeGreaterThan(5); } });
  it.each(FAULTS)("%s changes the motor only in a plausible way", (f) => {
    const { before: a, now: b } = compareFault({ level: 0.8, ...NEEDS[f]?.cfg }, f); for (const x of [b.i, b.t, b.n, b.w, b.b, b.v]) expect(Number.isFinite(x)).toBe(true);
    if (["overload", "overcurrent", "undervoltage", "phaseLoss", "jam", "locked"].includes(f)) expect(b.i).toBeGreaterThan(a.i * 1.1); if (["blockedFan", "fanLoss", "water", "hot", "restarts", "turnFault"].includes(f)) expect(b.w).toBeGreaterThan(a.w + 10);
    if (["bearing", "lube", "bearingCurrent", "misalign"].includes(f)) expect(b.b).toBeGreaterThan(a.b + 5); if (["bearing", "unbalance", "misalign", "lube", "bearingCurrent"].includes(f)) expect(b.v).toBeGreaterThan(a.v * 1.3);
    if (["locked", "jam"].includes(f)) expect(b.n).toBeLessThan(100); if (f === "insulation") expect(b).toEqual(a); if (f === "encoder") expect(b.trip).toBe("encoder"); if (f === "driveLimit") expect(b.n).toBeLessThan(a.n);
  });
});
describe("exchange format", () => {
  it("round trip keeps the setup", () => { const e = settled({ level: 0.7 }), s = exportState(e, "A"), r = importState(JSON.stringify(s)); expect(r.ok && r.setup).toEqual(s.setup); expect(s.motor.power_W).toBeCloseTo((s.motor.torque_Nm * s.motor.speed_rpm * Math.PI) / 30, 3); });
  it("refuses broken, foreign and out-of-range data", () => { const s = exportState(settled({}), "A"), w = (p: object) => importState(JSON.stringify({ ...s, setup: { ...s.setup, ...p } })); expect(importState("{").ok).toBe(false); expect(importState("null").ok).toBe(false); expect(importState(JSON.stringify({ ...s, schema: "motor-simulator/2.0" })).ok).toBe(false); for (const p of [{ pn: 1e9 }, { un: 6000 }, { poles: 5 }, { variant: "toString" }, { load: "constructor" }, { level: null }, { fault: "x" }]) expect(w(p).ok, JSON.stringify(p)).toBe(false); });
});
describe("inquiry and offers", () => {
  const O = makeOffers(EMPTY), kinds = (i: number, k: string) => checkOffer(EMPTY, O[i], O).filter((x) => x.kind === k).map((x) => x.field);
  it("finds built-in deviations and gaps", () => { expect(kinds(0, "deviation")).toEqual([]); expect(kinds(0, "missing")).toEqual(["docs"]); expect(kinds(1, "deviation")).toEqual(expect.arrayContaining(["voltage", "cooling", "rise"])); expect(kinds(1, "missing")).toContain("testing"); expect(kinds(2, "missing")).toEqual(expect.arrayContaining(["heater", "altitude", "pf", "mass"])); expect(kinds(2, "compat")).toEqual(expect.arrayContaining(["startTorque", "h"])); });
  it("a hazardous area is never confirmed automatically", () => { const q = { ...EMPTY, hazard: "gas" }, A = makeOffers(q); expect(checkOffer(q, A[0], A).some((x) => x.field === "hazard" && x.kind === "ask")).toBe(true); expect(checkOffer(q, A[2], A).some((x) => x.field === "hazard" && x.kind === "compat")).toBe(true); });
  it("contains no price, delivery time or order code", () => { expect(JSON.stringify(O)).not.toMatch(/€|EUR|price|week|order/i); });
  it("has all 29 fields with valid defaults", () => { expect(FIELDS).toHaveLength(29); expect(parseInquiry(JSON.stringify({ schema: INQ_SCHEMA, inquiry: EMPTY }))).toEqual(EMPTY); expect(parseInquiry(JSON.stringify({ schema: INQ_SCHEMA, inquiry: { ...EMPTY, power: "abc" } }))).toBeNull(); expect(parseInquiry(JSON.stringify({ schema: INQ_SCHEMA, inquiry: { ...EMPTY, mount: "X" } }))).toBeNull(); });
  it("CSV is quoted and safe for spreadsheets", () => { expect(csvCell('a;"b"')).toBe('"a;""b"""'); expect(csvCell("=1+1")).toBe("'=1+1"); expect(csvCell("-5")).toBe("-5"); expect(toCsv([["ä", "1"]])).toBe("\uFEFFä;1"); });
});
describe("replacement", () => {
  const verdict = (i: number, k: string, p = OLD) => RFIELDS.find((f) => f.k === k)!.judge(p[k], alternatives(p)[i].v[k]);
  it("covers 16 points", () => expect(RFIELDS).toHaveLength(16));
  it("same power, voltage and speed can still fail mechanically", () => { expect(verdict(1, "power")).toBe("same"); expect(verdict(1, "voltage")).toBe("same"); expect(verdict(1, "speed")).toBe("same"); expect(verdict(1, "h")).toBe("adapt"); expect(verdict(1, "holes")).toBe("adapt"); });
  it("wrong voltage does not fit, missing data asks", () => { expect(verdict(2, "voltage")).toBe("no"); expect(verdict(0, "mass", { ...OLD, mass: "" })).toBe("ask"); });
});
