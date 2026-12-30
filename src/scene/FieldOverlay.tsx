import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { t } from "../i18n";
import { TAU } from "../sim/machine";
import { ROTOR_BARS, STATOR_SLOTS, fieldHarmonic, makeWinding, slotCurrent } from "../sim/winding";
import { engine, shown, useUI } from "../store";
import { Tag } from "./bits";
import { BORE, CORE_RO, GAP, ROTOR_SLOTS_WOUND, SLOT_D } from "./dims";
import { fieldLines, polar, slotAngle } from "./geo";
import { COLORS, useGeo } from "./mats";

const no = () => null;
/** Round face with a dot (current towards the viewer) or a cross (away). */
function currentTexture(kind: "dot" | "cross") {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.beginPath(); x.arc(32, 32, 31, 0, TAU); x.fill(); x.strokeStyle = x.fillStyle = "#1b2226"; x.lineWidth = 7;
  if (kind === "dot") { x.beginPath(); x.arc(32, 32, 10, 0, TAU); x.fill(); } else { x.beginPath(); x.moveTo(17, 17); x.lineTo(47, 47); x.moveTo(47, 17); x.lineTo(17, 47); x.stroke(); }
  const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return q;
}
let faces: [THREE.Texture, THREE.Texture] | null = null;
/** Two instanced sets (dots and crosses) whose size follows the momentary current. */
function Currents({ count, radius, size, value, color, spin }: { count: number; radius: number; size: number; value: (k: number) => number; color: (k: number) => string; spin?: () => number }) {
  faces ??= [currentTexture("dot"), currentTexture("cross")];
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)], m = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const off = spin?.() ?? 0;
    for (let k = 0; k < count; k++) {
      const i = value(k), a = slotAngle(k, count) + off, s = size * Math.min(1, Math.sqrt(Math.abs(i)));
      refs.forEach((r, q) => {
        if (!r.current) return; const show = q === 0 ? i > 0.02 : i < -0.02;
        m.position.set(...polar(radius, a), 0); m.scale.setScalar(show ? s : 0.00001); m.updateMatrix(); r.current.setMatrixAt(k, m.matrix); r.current.setColorAt(k, c.set(color(k)));
      });
    }
    refs.forEach((r) => { if (r.current) { r.current.instanceMatrix.needsUpdate = true; if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true; } });
  });
  return <>{refs.map((r, q) => <instancedMesh key={q} ref={r} args={[undefined, undefined, count]} raycast={no} frustumCulled={false}><circleGeometry args={[1, 24]} /><meshBasicMaterial map={faces![q]} transparent toneMapped={false} depthWrite={false} /></instancedMesh>)}</>;
}
const ARROW = (() => new THREE.ShapeGeometry(new THREE.Shape([[0, -0.1], [0.62, -0.1], [0.62, -0.28], [1, 0], [0.62, 0.28], [0.62, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)))))();

/**
 * Conceptual field picture in the cut plane. The slot currents come from the winding layout, the field axis from their
 * harmonic analysis, the lines from the analytic field between two smooth iron cylinders.
 */
export function FieldOverlay({ poles, slipring }: { poles: number; slipring: boolean }) {
  const pp = poles / 2, S = STATOR_SLOTS[poles], w = useMemo(() => makeWinding(S, poles), [S, poles]), r = BORE[poles], d = SLOT_D[poles], rg = r - GAP / 2;
  const s = useUI(), lang = s.lang; void lang;
  const spin = useRef<THREE.Group>(null), arrows = useRef<THREE.InstancedMesh>(null), forces = useRef<THREE.InstancedMesh>(null);
  const lineMat = useRef<THREE.LineBasicMaterial>(null), haze = useRef<THREE.MeshBasicMaterial>(null);
  const lines = useGeo(() => fieldLines(pp, rg, CORE_RO), [poles]);
  /** Field axis (an outward peak, that is a south pole of the stator) at zero phase angle, in clockwise slot direction. */
  const a0 = useMemo(() => fieldHarmonic(w, 0, pp).angle + Math.PI / pp, [w, pp]); // slots run clockwise here, which mirrors the sign
  const wt = () => shown.field * pp, axis = () => -(a0 + shown.field);
  const NB = slipring ? ROTOR_SLOTS_WOUND[poles] : ROTOR_BARS[poles], rBar = r - GAP - (slipring ? 0.1 : 0.11);
  const strength = () => (engine.on ? Math.min(1.1, engine.op.flux) : 0);
  /**
   * Rotor current from motion through the field, lagging by the rotor impedance angle. With clockwise rotation and
   * positive slip the bar moves backwards through the field, so the induced current is opposite in sign to the radial field.
   */
  const bar = (k: number) => {
    if (!engine.on) return 0;
    const a = slotAngle(k, NB) - shown.rotor, lag = engine.op.phi2 / pp, sg = engine.op.s >= 0 ? 1 : -1;
    return -sg * Math.cos(pp * (a - sg * lag - axis())) * Math.min(1, engine.op.i2 / (1.6 * engine.machine.rated.i2));
  };
  const hazeGeo = useGeo(() => {
    const g = new THREE.RingGeometry(r - GAP - 0.2, r + d, 96 * Math.min(3, pp), 1), p = g.attributes.position, c: number[] = [];
    const N = new THREE.Color(COLORS.north), Z = new THREE.Color(COLORS.south);
    for (let i = 0; i < p.count; i++) { const b = Math.cos(pp * Math.atan2(p.getY(i), p.getX(i))), q = b < 0 ? N : Z, k = Math.abs(b) ** 0.7; c.push(q.r, q.g, q.b, k * 0.55); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 4)); return g;
  }, [poles]);
  const NV = Math.max(24, 8 * poles), m = useMemo(() => new THREE.Object3D(), []), col = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const B = strength(), ax = axis();
    if (spin.current) spin.current.rotation.z = ax;
    if (lineMat.current) lineMat.current.opacity = 0.95 * Math.min(1, B);
    if (haze.current) haze.current.opacity = Math.min(1, B);
    if (arrows.current) {
      for (let k = 0; k < NV; k++) {
        const a = (k / NV) * TAU, b = Math.cos(pp * a) * B, len = 0.3 * Math.abs(b) + 1e-5;
        m.position.set(...polar(rg - (b > 0 ? len / 2 : -len / 2), a), 0.006); m.rotation.z = b > 0 ? a : a + Math.PI; m.scale.set(len, 0.16 * Math.min(1, Math.abs(b) * 1.5) + 1e-5, 1);
        m.updateMatrix(); arrows.current.setMatrixAt(k, m.matrix); arrows.current.setColorAt(k, col.set(b < 0 ? COLORS.north : COLORS.south));
      }
      arrows.current.instanceMatrix.needsUpdate = true; if (arrows.current.instanceColor) arrows.current.instanceColor.needsUpdate = true;
    }
    if (forces.current) {
      const step = Math.max(1, Math.round(NB / 28));
      for (let k = 0; k < NB; k++) {
        const a = slotAngle(k, NB) - shown.rotor, f = k % step ? 0 : bar(k) * Math.cos(pp * (a - ax)) * B; // tangential force, + = counter-clockwise
        const len = 0.3 * Math.min(1, Math.abs(f)) + 1e-5;
        m.position.set(...polar(rBar - 0.12, a), 0.012); m.rotation.z = a + (f >= 0 ? 1 : -1) * (Math.PI / 2); m.scale.set(len, 0.13, 1); if (Math.abs(f) < 0.02) m.scale.setScalar(1e-5);
        m.updateMatrix(); forces.current.setMatrixAt(k, m.matrix);
      }
      forces.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group position={[0, 0, 0.215]}>
      <group ref={spin}>
        {s.fieldVectors && <mesh geometry={hazeGeo} raycast={no} renderOrder={2}><meshBasicMaterial ref={haze} vertexColors transparent depthWrite={false} toneMapped={false} /></mesh>}
        {s.fieldLines && <lineSegments geometry={lines} position={[0, 0, 0.004]} raycast={no} renderOrder={3}><lineBasicMaterial ref={lineMat} color="#ffffff" transparent depthWrite={false} toneMapped={false} /></lineSegments>}
        {s.fieldVectors && <instancedMesh ref={arrows} args={[ARROW, undefined, NV]} raycast={no} frustumCulled={false} renderOrder={4}><meshBasicMaterial toneMapped={false} transparent depthWrite={false} /></instancedMesh>}
        {engine.on && Array.from({ length: poles }, (_, k) => <Tag key={k} p={[...polar(CORE_RO - 0.09, (k * Math.PI) / pp), 0.02]} text={k % 2 ? "N" : "S"} tone={k % 2 ? COLORS.north : COLORS.south} />)}
      </group>
      {s.slotCurrents && <group position={[0, 0, 0.01]}><Currents count={S} radius={r + d * 0.55} size={Math.min(0.062, (2.1 / S) * r)} value={(k) => (engine.on ? slotCurrent(w, k, wt()) : 0)} color={(k) => [COLORS.u, COLORS.v, COLORS.w][w.side[k].phase]} /></group>}
      {s.rotorCurrents && <group position={[0, 0, 0.01]}><Currents count={NB} radius={rBar} size={Math.min(0.06, (2.2 / NB) * r)} value={bar} color={() => "#f1f4f5"} spin={() => -shown.rotor} /></group>}
      {s.forces && <instancedMesh ref={forces} args={[ARROW, undefined, NB]} raycast={no} frustumCulled={false} renderOrder={5}><meshBasicMaterial color={COLORS.force} toneMapped={false} depthWrite={false} transparent side={THREE.DoubleSide} /></instancedMesh>}
      {s.forces && engine.op.t !== 0 && <Tag p={[0, 0, 0.02]} text={engine.op.s >= 0 ? t("Force on the bars: with the rotation", "Kraft auf die Stäbe: in Drehrichtung") : t("Force on the bars: braking", "Kraft auf die Stäbe: bremsend")} tone={COLORS.force} />}
    </group>
  );
}
