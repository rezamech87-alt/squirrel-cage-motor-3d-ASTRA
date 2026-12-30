import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TAU } from "../sim/machine";
import type { Winding } from "../sim/winding";

export type V3 = [number, number, number];
/** Slots are numbered clockwise seen from the drive end (+z), the standard direction of rotation. */
export const slotAngle = (k: number, n: number) => -(k * TAU) / n;
export const polar = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];
export const merge = (gs: THREE.BufferGeometry[]) => {
  const flat = gs.map((g) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute("uv"); return h; });
  const m = mergeGeometries(flat)!; gs.forEach((g) => g.dispose()); return m;
};
/** Closed profile [radius, z] turned around the z axis, with crisp edges. */
export function lathe(points: [number, number][], seg = 72) {
  // Faces must point outwards, otherwise the solid cut faces would appear on the wrong side.
  const area = points.reduce((a, p, i) => { const q = points[(i + 1) % points.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
  const profile = area < 0 ? [...points].reverse() : points;
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const [a, b] = [profile[i], profile[i + 1]];
    if (a[0] < 1e-6 && b[0] < 1e-6) continue;
    const g = new THREE.LatheGeometry([new THREE.Vector2(...a), new THREE.Vector2(...b)], seg); g.rotateX(Math.PI / 2); parts.push(g);
  }
  return merge(parts);
}
/** Cylinder section; the profile runs so that the faces point outwards. */
export const ring = (ri: number, ro: number, w: number, z = 0, seg = 72) =>
  lathe([[ri, z + w / 2], [ri, z - w / 2], [ro, z - w / 2], [ro, z + w / 2], [ri, z + w / 2]].map(([r, q]) => [r, q] as [number, number]), seg);
export const tube = (pts: V3[], r: number, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), seg, r, 8);
export const box = (s: V3, p: V3, rot: V3 = [0, 0, 0]) => new THREE.BoxGeometry(...s).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
export const rod = (r: number, l: number, p: V3, axis: "x" | "y" | "z" = "z", seg = 20) => {
  const g = new THREE.CylinderGeometry(r, r, l, seg); if (axis === "z") g.rotateX(Math.PI / 2); if (axis === "x") g.rotateZ(Math.PI / 2); return g.translate(...p);
};
export const extrude = (pts: [number, number][], z0: number, z1: number, holes: [number, number][][] = [], steps = 1) => {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
  s.holes.push(...holes.map((h) => new THREE.Path(h.map((p) => new THREE.Vector2(...p)))));
  return new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, steps, curveSegments: 1 }).translate(0, 0, z0);
};
/** Turns a geometry progressively around z: rotor bars are skewed by about one stator slot. */
export function twist(g: THREE.BufferGeometry, perUnit: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getZ(i) * perUnit, c = Math.cos(a), s = Math.sin(a), x = p.getX(i), y = p.getY(i); p.setXY(i, x * c - y * s, x * s + y * c); }
  g.computeVertexNormals(); return g;
}
const arc = (r: number, a0: number, a1: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / n));

/** Slotted ring outline. `out` = +1: slots open towards the bore (stator); -1: slots open towards the outside (rotor). */
export function slottedCircle(n: number, r: number, depth: number, open: number, wide: number, out: 1 | -1): [number, number][] {
  const pts: [number, number][] = [], p = TAU / n, lip = 0.022 * out, sh = 0.045 * out, d = depth * out;
  for (let k = 0; k < n; k++) {
    const a = -slotAngle(k, n), o = (open * p) / 2, w = (wide * p) / 2;
    pts.push(polar(r, a - o), polar(r + lip, a - o), polar(r + sh, a - w), ...arc(r + d, a - w, a + w, 2), polar(r + sh, a + w), polar(r + lip, a + o), ...arc(r, a + o, a + p - o, 4).slice(0, -1));
  }
  return pts;
}
/** Filling of slot k between radii r0 and r1. */
export const slotFill = (k: number, n: number, r0: number, r1: number, wide: number) => {
  const a = slotAngle(k, n), w = (wide * TAU) / n / 2; return [...arc(r0, a - w, a + w, 2), ...arc(r1, a + w, a - w, 2)];
};
/** Flat conductor bundle swept along a path; `hr` is the half height in radial direction. */
export function strap(path: V3[], hw: number, hr: number, form = false) {
  const c = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, "catmullrom", form ? 0.06 : 0.25), N = 22, K = 8, q = form ? 0.12 : 0.6;
  const pos: number[] = [], ind: number[] = [], T = new THREE.Vector3(), R = new THREE.Vector3(), B = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const p = c.getPointAt(i / N); c.getTangentAt(i / N, T);
    R.set(p.x, p.y, 0).normalize(); R.addScaledVector(T, -R.dot(T)).normalize(); B.crossVectors(R, T);
    for (let k = 0; k < K; k++) {
      const a = ((k + 0.5) / K) * TAU, u = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** q * hw, v = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** q * hr;
      pos.push(p.x + B.x * u + R.x * v, p.y + B.y * u + R.y * v, p.z + B.z * u + R.z * v);
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + ((k + 1) % K); ind.push(a, b, a + K, b, b + K, a + K); }
  for (let k = 1; k < K - 1; k++) { ind.push(0, k + 1, k); const e = N * K; ind.push(e, e + k, e + k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
}
/** End turns of a two-layer winding, one geometry per phase: from the far layer of slot k to the near layer of slot k + pitch. */
export function endTurns(w: Winding, rFar: number, rNear: number, z0: number, h: number, hr: number, form = false) {
  const by: THREE.BufferGeometry[][] = [[], [], []], half = (w.pitch / w.slots) * Math.PI, rm = (rFar + rNear) / 2;
  const slope = Math.atan2(h, half * rm), hw = Math.min(0.05, 0.47 * ((TAU * rm) / w.slots) * Math.sin(slope));
  for (let k = 0; k < w.slots; k++) for (const e of [1, -1]) {
    const a0 = slotAngle(k, w.slots), a1 = slotAngle(k + w.pitch, w.slots), P = (r: number, x: number, z: number): V3 => [...polar(r, a0 + (a1 - a0) * x), e * (z0 + z)];
    by[w.side[k].phase].push(strap([P(rFar, 0, 0.003), P(rFar, 0, 0.05), P(rFar, 0.06, 0.1), P(rFar, 0.42, h * 0.9), P(rm, 0.5, h + 0.03), P(rNear, 0.58, h * 0.9), P(rNear, 0.94, 0.1), P(rNear, 1, 0.05), P(rNear, 1, 0.003)], form ? hw * 0.82 : hw, hr, form));
  }
  return by.map(merge);
}
/** Field lines as contour lines of the vector potential of one pole-pair harmonic in smooth iron. Peak field points outwards at angle 0. */
export function fieldLines(pp: number, rGap: number, rOut: number) {
  const f = (r: number) => (r <= rGap ? (r / rGap) ** pp : ((rOut / r) ** pp - (r / rOut) ** pp) / ((rOut / rGap) ** pp - (rGap / rOut) ** pp));
  const NA = 48 * pp, NR = 64, pos: number[] = [], A = (i: number, j: number) => f(((i + 0.02) / NR) * rOut) * Math.sin((pp * j * TAU) / NA);
  const P = (i: number, j: number) => polar(((i + 0.02) / NR) * rOut, (j * TAU) / NA);
  for (const L of [-0.95, -0.8, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.8, 0.95]) for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NA; j++) for (const tri of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) {
    const hit: [number, number][] = [];
    for (let e = 0; e < 3; e++) {
      const [p, q] = [tri[e], tri[(e + 1) % 3]], a = A(p[0], p[1]) - L, b = A(q[0], q[1]) - L;
      if (a * b < 0) { const s = a / (a - b), [x0, y0] = P(p[0], p[1]), [x1, y1] = P(q[0], q[1]); hit.push([x0 + (x1 - x0) * s, y0 + (y1 - y0) * s]); }
    }
    if (hit.length === 2) pos.push(...hit[0], 0, ...hit[1], 0);
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
}
