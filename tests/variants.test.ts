import { expect, it } from "vitest";
import { POWERS, VARIANTS, VOLTS, VariantId, valid } from "../src/data/variants";
import { Engine } from "../src/sim/engine";
it.each(Object.keys(VARIANTS) as VariantId[])("variant %s: its preset is allowed and runs", (v) => {
  const V = VARIANTS[v], p = V.preset; expect(valid(v, p.un!, p.pn! / 1000)).toBe(true);
  const e = new Engine({ ...p, cooling: V.cooling }); e.settle(); expect(e.status).toBe("running"); expect(e.thermal.wind).toBeLessThan(130);
  expect(VOLTS.some((u) => POWERS.some((k) => !valid(v, u, k)))).toBe(true);
});
it("flagship: 400 kW, 6 kV, two poles", () => { const e = new Engine({ ...VARIANTS.C.preset }); e.settle(); expect(e.ns).toBe(3000); expect(e.machine.rated.n).toBeGreaterThan(2960); expect(e.machine.rated.i1).toBeGreaterThan(40); expect(e.machine.rated.i1).toBeLessThan(52); });
