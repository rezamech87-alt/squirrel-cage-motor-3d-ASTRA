import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { COMPONENTS } from "../src/data/components";
import { BORE, GAP, L, SLOT_D } from "../src/scene/dims";
import { endTurns, extrude, fieldLines, lathe, ring, slotFill, slottedCircle } from "../src/scene/geo";
import { POLES } from "../src/sim/machine";
import { ROTOR_BARS, STATOR_SLOTS, makeWinding } from "../src/sim/winding";

/** Signed volume: positive when all faces of a closed body point outwards, which the solid cut faces rely on. */
function volume(g: THREE.BufferGeometry) {
  const p = (g.index ? g.toNonIndexed() : g).attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0;
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); v += a.dot(b.cross(c)) / 6; }
  return v;
}
describe("geometry", () => {
  it("rings and turned parts are closed and face outwards in either point order", () => {
    expect(volume(ring(1, 2, 1))).toBeCloseTo(Math.PI * 3, 1);
    const p: [number, number][] = [[0, 0], [1, 0], [1, 2], [0, 2]];
    expect(volume(lathe([...p, p[0]]))).toBeCloseTo(2 * Math.PI, 1); expect(volume(lathe([...p, p[0]].reverse() as typeof p))).toBeCloseTo(2 * Math.PI, 1);
  });
  it.each(POLES)("%i poles: slotted cores, conductors and end turns are solid", (p) => {
    const S = STATOR_SLOTS[p], r = BORE[p], d = SLOT_D[p];
    const area = volume(extrude(slottedCircle(ROTOR_BARS[p], r - GAP, 0.2, 0.16, 0.46, -1), 0, 1));
    expect(area).toBeGreaterThan(1); expect(area).toBeLessThan(Math.PI * r * r);
    expect(volume(extrude(slotFill(3, S, r + 0.05, r + d, 0.4), 0, L))).toBeGreaterThan(0);
    for (const g of endTurns(makeWinding(S, p), r + d * 0.75, r + d * 0.35, L / 2, 0.36, 0.04)) expect(volume(g)).toBeGreaterThan(0);
    expect(fieldLines(p / 2, r, 1.245).attributes.position.count).toBeGreaterThan(200);
  });
});
describe("content", () => {
  it("explains every part in both languages", () => { for (const c of Object.values(COMPONENTS)) for (const l of [c.name, c.what, c.more]) { expect(l.en.length).toBeGreaterThan(2); expect(l.de.length).toBeGreaterThan(2); } });
  it("covers the parts required for the squirrel-cage motor", () => {
    for (const id of ["housing", "ribs", "statorCore", "statorSlots", "windings", "endTurns", "rotorCore", "rotorBars", "endRings", "airGap", "shaft", "key", "bearingDE", "bearingNDE", "shieldDE", "shieldNDE", "fan", "fanCover", "terminalBox", "terminals", "cableEntries", "ground", "feet", "flange", "nameplate", "tempSensors", "encoder", "heater", "grease", "insulatedBearing"]) expect(COMPONENTS[id], id).toBeTruthy();
  });
});
