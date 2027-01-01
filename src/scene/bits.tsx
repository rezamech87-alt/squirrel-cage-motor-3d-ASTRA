import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { engine, shown, ui, useUI } from "../store";
import { BRG } from "./dims";
import { V3, ring, tube } from "./geo";
import { Geo, M, MatName, useGeo } from "./mats";

/** Seen from the drive end the motor turns clockwise, so angles around +z are negative. */
export const rotorAngle = () => -shown.rotor;
export function Spin({ a = rotorAngle, children }: { a?: () => number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { if (ref.current) ref.current.rotation.z = a(); });
  return <group ref={ref}>{children}</group>;
}
export function Around({ count, radius, z = 0, n, geo, angles, deps = [] }: { count?: number; radius: number; z?: number; n: MatName; geo: () => THREE.BufferGeometry; angles?: number[]; deps?: React.DependencyList }) {
  const list = useMemo(() => angles ?? Array.from({ length: count ?? 0 }, (_, i) => (i / (count ?? 1)) * Math.PI * 2), [angles, count]);
  const ref = useRef<THREE.InstancedMesh>(null), g = useGeo(geo, deps);
  useLayoutEffect(() => {
    const m = new THREE.Object3D();
    list.forEach((a, i) => { m.position.set(Math.cos(a) * radius, Math.sin(a) * radius, z); m.rotation.set(0, 0, a); m.updateMatrix(); ref.current!.setMatrixAt(i, m.matrix); });
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere();
  }, [list, radius, z]);
  return <instancedMesh key={list.length} ref={ref} args={[g, undefined, list.length]} castShadow receiveShadow><M n={n} /></instancedMesh>;
}
/** Deep-groove ball bearing. The cage speed follows from the ball geometry: 0.5 (1 - d / dm). */
export function Bearing({ ri, ro, w }: { ri: number; ro: number; w: number }) {
  const rm = (ri + ro) / 2, d = BRG.d * Math.min(1, (ro - ri) / (BRG.ro - BRG.ri - 0.002)), h = (ro - ri) * 0.27, cage = 0.5 * (1 - d / (2 * rm));
  return (
    <>
      <Spin><Geo n="steel" f={() => ring(ri, ri + h, w)} /></Spin>
      <Geo n="steel" f={() => ring(ro - h, ro, w)} />
      <Spin a={() => rotorAngle() * cage}>
        <Around count={BRG.z} radius={rm} n="shaft" geo={() => new THREE.SphereGeometry(d / 2, 24, 16)} />
        <Geo n="brass" f={() => ring(rm - 0.012, rm + 0.012, d * 0.8)} />
      </Spin>
    </>
  );
}

let dash: THREE.Texture | null = null;
function dashes() {
  if (dash) return dash;
  const c = document.createElement("canvas"); c.width = 64; c.height = 2;
  const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 44, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,1)"); x.fillStyle = g; x.fillRect(0, 0, 44, 2);
  dash = new THREE.CanvasTexture(c); dash.wrapS = THREE.RepeatWrapping; return dash;
}
/** Moving dashes along a path. `speed()` in units per second is read every frame from the simulation. */
export function Flow({ pts, r = 0.02, color, speed, spacing = 0.7, on = true, front = false }: { on?: boolean; front?: boolean; pts: V3[]; r?: number; color: string; speed: () => number; spacing?: number }) {
  const g = useGeo(() => tube(pts, r, 90), [JSON.stringify(pts), r]);
  const mat = useMemo(() => {
    const t = dashes().clone(); t.needsUpdate = true;
    t.repeat.set(Math.max(1, Math.round(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getLength() / spacing)), 1);
    return new THREE.MeshBasicMaterial({ map: t, color, transparent: true, depthWrite: false, depthTest: !front, toneMapped: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, spacing]);
  useEffect(() => () => { mat.map?.dispose(); mat.dispose(); }, [mat]);
  useFrame(() => { const v = speed(); mat.map!.offset.x -= (v * shown.dt) / spacing; mat.opacity = Math.min(1, 0.12 + Math.abs(v) * 1.2); });
  return <mesh visible={on} renderOrder={front ? 5 : 0} geometry={g} material={mat} raycast={() => null} />;
}
/** Text label as a plain element beside the canvas that follows a 3D point. */
export function Tag({ p, text, tone }: { p: V3; text: string; tone?: string }) {
  const anchor = useRef<THREE.Group>(null), el = useRef<HTMLSpanElement | null>(null), w = useMemo(() => new THREE.Vector3(), []);
  const host = useThree((s) => s.gl.domElement.parentElement);
  useEffect(() => {
    if (!host) return; const e = document.createElement("span"); e.className = "tag3d"; e.style.visibility = "hidden"; host.appendChild(e); el.current = e;
    return () => { e.remove(); el.current = null; };
  }, [host]);
  useEffect(() => { if (el.current) { el.current.textContent = text; el.current.style.borderLeftColor = tone ?? ""; } }, [text, tone, host]);
  useFrame(({ camera, size }) => {
    const e = el.current, g = anchor.current; if (!e || !g) return;
    g.getWorldPosition(w).project(camera);
    let on = w.z < 1 && Math.abs(w.x) < 1 && Math.abs(w.y) < 1;
    for (let o: THREE.Object3D | null = g; o && on; o = o.parent) on = o.visible;
    e.style.visibility = on ? "visible" : "hidden";
    if (on) e.style.transform = `translate(${((w.x + 1) / 2) * size.width}px, ${((1 - w.y) / 2) * size.height}px) translate(-50%, -50%)`;
  });
  return <group ref={anchor} position={p} />;
}
export const airSpeed = () => engine.cfg.fault === "fanLoss" ? 0 : (engine.cfg.cooling === "IC416" ? 1 : engine.n / 1500) * (engine.cfg.fault === "blockedFan" ? 0.4 : 2.2);
export const waterSpeed = () => (engine.cfg.fault === "water" ? 0 : 1.4);
export const useCfg = () => { useUI((s) => s.revision); return engine.cfg; };
export const lang = () => ui().lang;
