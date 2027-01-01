import { expect, it } from "vitest";
import { findAll, Hit } from "../src/data/search";
import { COMPONENTS } from "../src/data/components";
const all: Hit[] = Object.entries(COMPONENTS).map(([id, c]) => ({ kind: "part", id, en: c.name.en, de: c.name.de }));
it("finds every part by its English and German name", () => { for (const h of all) for (const n of [h.en, h.de]) expect(findAll(n, all, 99).map((x) => x.id)).toContain(h.id); });
it("ignores case and accents and accepts nonsense", () => { expect(findAll("LUFTER", all)[0].de).toMatch(/Lüfter/); expect(findAll("   ", all)).toEqual([]); expect(findAll("(x[", all)).toEqual([]); });
