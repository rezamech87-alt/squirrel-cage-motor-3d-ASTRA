/** Fits the circuit values in src/sim/machine.ts (FIT) to the published motors in src/data/reference.ts. Run: npx vite-node tools/fit.ts */
import { REFERENCES, Reference } from "../src/data/reference";
import { Machine, atLoad, makeMachine, omega, solve } from "../src/sim/machine";
/** Expected stator resistance, iron resistance and harmonic torque. They keep the split of the losses plausible. */
const PRIOR: Record<string, [number, number, number]> = { "15": [0.0245, 55, 0.2], "90": [0.014, 75, 0.15], "1250": [0.0075, 95, 0.1], "5000": [0.0045, 150, 0.08] };
const NAMES = ["r1", "x1", "xm", "rfe", "r2Run", "r2Lock", "x2Run", "x2Lock", "pfw", "add"];
function fit(R: Reference) {
  const z = R.un ** 2 / (R.pn / 0.78), [r1, rfe, harm] = PRIOR[R.id], s = { u: R.un, f: 50 };
  const build = (p: number[]) => {
    const m = { ...makeMachine({ pn: R.pn, un: R.un, poles: 4, cage: "aluminium" }), rated: undefined } as unknown as Machine, q = p.map(Math.exp);
    [m.r1, m.x1, m.xm, m.rfe, m.r2Run, m.r2Lock, m.x2Run, m.x2Lock] = q.slice(0, 8).map((v) => v * z);
    m.pfw = R.pn * q[8]; m.kAdd = (q[9] * R.pn) / (R.pn / (Math.sqrt(3) * R.un * 0.8)) ** 2; m.harm = (harm * R.pn) / omega(1500);
    let lo = 1275, hi = 1500; for (let i = 0; i < 45; i++) { const n = (lo + hi) / 2; if (solve(m, s, n).pshaft > R.pn) lo = n; else hi = n; }
    m.rated = solve(m, s, lo); m.tn = m.rated.tShaft; return m;
  };
  const out = (m: Machine): Record<string, number> => {
    const L = solve(m, s, 0), h = atLoad(m, 0.5), q = atLoad(m, 0.75); let b = 0; for (let i = 0; i < 160; i++) b = Math.max(b, solve(m, s, 1000 + i * 3.1).tShaft);
    return { n: m.rated.n, i: m.rated.i1, eta: R.pn / m.rated.pin, pf: m.rated.pf, ist: L.i1 / m.rated.i1, tst: L.t / m.tn, tb: b / m.tn, eta50: h.pshaft / h.pin, pf50: h.pf, eta75: q.pshaft / q.pin, pf75: q.pf };
  };
  const W: Record<string, number> = { n: 1.2, i: 0.005 * R.i, eta: 0.001, pf: 0.008, ist: 0.12, tst: 0.05, tb: 0.07, eta50: 0.002, pf50: 0.015, eta75: 0.0015, pf75: 0.01 };
  const p0 = [r1, 0.08, 3, rfe, 0.02, 0.035, 0.11, 0.07, 0.006, 0.012].map(Math.log);
  const cost = (p: number[]) => {
    const o = out(build(p)); if (!Number.isFinite(o.n)) return 1e9;
    let c = 0; for (const k in W) { const t = (R as unknown as Record<string, number | undefined>)[k]; if (t !== undefined) c += ((o[k] - t) / W[k]) ** 2; }
    return c + p.reduce((a, v, i) => a + (i === 0 || i === 3 ? 40 : 0.03) * (v - p0[i]) ** 2, 0) + 50 * Math.max(0, p[7] - p[6]) ** 2 + 50 * Math.max(0, p[4] - p[5]) ** 2;
  };
  let best = p0, c = cost(best), sig = 0.15, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, nrm = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283 * rnd());
  for (let i = 0; i < 16000; i++) { const q = best.map((v) => v + sig * nrm() * (rnd() < 0.4 ? 1 : 0)), k = cost(q); if (k < c) { best = q; c = k; sig = Math.min(0.3, sig * 1.15); } else sig = Math.max(0.0008, sig * 0.992); if (i % 3000 === 2999) sig = 0.08; }
  const m = build(best), o = out(m);
  console.log(`\n${R.pn / 1000} kW, cost ${c.toFixed(2)}\n ` + best.map((v, i) => `${NAMES[i]}: ${+Math.exp(v).toPrecision(4)}`).join(", "));
  console.log(" " + Object.keys(W).map((k) => `${k} ${o[k].toPrecision(4)} (${(R as unknown as Record<string, number>)[k] ?? "-"})`).join("  "));
  console.log(` losses W: ${Math.round(m.rated.pcu1)} ${Math.round(m.rated.pfe)} ${Math.round(m.rated.pcu2)} ${Math.round(m.rated.pfw)} ${Math.round(m.rated.padd)}`);
}
REFERENCES.forEach(fit);
