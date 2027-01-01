/** Prints the comparison tables used in the documents: npx vite-node tools/tables.ts */
import { REFERENCES } from "../src/data/reference";
import { makeMachine, keyPoints, atLoad, POLES, DEFAULT_SPEC } from "../src/sim/machine";
import { electromagnetic, masses, mechanical } from "../src/sim/design";
import { simulateStart, Starter } from "../src/sim/engine";
const f = (x: number, d = 2) => x.toFixed(d);
for (const r of REFERENCES) { const m = makeMachine({ pn: r.pn, un: r.un, poles: 4, cage: "aluminium" }), k = keyPoints(m, { u: r.un, f: 50 }), o = m.rated; console.log(`| ${r.source}, ${r.pn / 1000} kW | ${r.n} / ${f(o.n, 0)} | ${r.i} / ${f(o.i1, 1)} | ${r.pf} / ${f(o.pf)} | ${f(r.eta * 100, 1)} / ${f((o.pshaft / o.pin) * 100, 1)} | ${f(r.ist, 1)} / ${f(k.locked.i1 / o.i1, 1)} | ${f(r.tst, 1)} / ${f(k.locked.t / m.tn, 1)} | ${f(r.tb, 1)} / ${f(k.breakdown.tShaft / m.tn, 1)} |`); }
for (const p of POLES) { const m = makeMachine({ ...DEFAULT_SPEC, poles: p }); console.log(p, f(m.rated.n, 0), f(m.rated.i1, 1), f(m.tn, 0), f(m.rated.pf), f((m.rated.pshaft / m.rated.pin) * 100, 1)); }
const M = makeMachine(DEFAULT_SPEC), e = electromagnetic(M), w = masses(M), q = mechanical(M, 2000); console.log(e, w, q, atLoad(M, 1).s);
for (const s of ["dol", "yd", "soft", "vfd"] as Starter[]) for (const load of ["pump", "fan", "conveyor"] as const) { const r = simulateStart({ starter: s, load, level: load === "conveyor" ? 1 : 0.8 }, 40); console.log(`| ${s} | ${load} | ${f(r.iMax, 1)} | ${r.started ? f(r.tDone, 1) : "no start"} | ${f(r.rotorHeat / 1000, 1)} |`); }
