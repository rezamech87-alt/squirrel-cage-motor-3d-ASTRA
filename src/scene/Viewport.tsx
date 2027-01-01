import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as Controls } from "three-stdlib";
import { VIEWS } from "../data/views";
import { VARIANTS } from "../data/variants";
import { configure, engine, set, setVariant, setView, shown, ui, useUI } from "../store";
import { go } from "../ui/nav";
import { H } from "./dims";
import { MaterialSync, registry, sectionPlane } from "./mats";
import { Motor } from "./Motor";

/** Parts that are hidden from the usual side get their own direction of view. */
const SIDE: Record<string, [number, number, number]> = { nameplate: [1, 0.2, -0.55], encoder: [0.9, 0.45, -1], fan: [0.9, 0.35, -1], fanCover: [0.9, 0.35, -1] };
function CameraRig() {
  const { camera, controls, gl } = useThree(), nonce = useUI((s) => s.nonce);
  const anim = useRef<{ t: number; p0: THREE.Vector3; q0: THREE.Vector3; p1: THREE.Vector3; q1: THREE.Vector3 } | null>(null), first = useRef(true);
  useEffect(() => {
    const c = controls as unknown as Controls | null; if (!c) return;
    const u = ui(), v = VIEWS[u.view], p1 = new THREE.Vector3(...v.pos), q1 = new THREE.Vector3(...v.at3), tall = VARIANTS[u.variant].body === "modular" && ["exterior", "transparent", "long", "trans", "cooling", "exploded", "terminal"].includes(u.view), o = u.focus ? registry.get(u.focus) : null;
    if (tall) { p1.sub(q1).multiplyScalar(1.3); q1.y += 0.75; p1.add(q1); }
    if (o) {
      o.updateWorldMatrix(true, true);
      const s = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere());
      const side = SIDE[u.focus!], wide = gl.domElement.clientWidth / Math.max(1, gl.domElement.clientHeight);
      q1.copy(s.center); (side ? p1.set(...side) : p1.copy(camera.position).sub(c.target)).normalize().multiplyScalar(Math.max(1.6, s.radius * (side ? 4.2 : 3.1)) * Math.max(1, 1.2 / wide)).add(q1);
    } else {
      // Narrow windows: step back so that the motor still fits.
      const wide = gl.domElement.clientWidth / Math.max(1, gl.domElement.clientHeight);
      if (wide < 1.5) p1.sub(q1).multiplyScalar(Math.min(2.4, 1.5 / wide)).add(q1);
    }
    if (first.current) { camera.position.copy(p1); c.target.copy(q1); c.update(); first.current = false; }
    else anim.current = { t: 0, p0: camera.position.clone(), q0: c.target.clone(), p1, q1 };
  }, [nonce, controls, camera, gl]);
  useFrame((_, dt) => {
    const c = controls as unknown as Controls | null, a = anim.current; if (!c || !a) return;
    a.t = Math.min(1, a.t + Math.min(dt, 0.1) / 0.9);
    const s = a.t * a.t * (3 - 2 * a.t);
    // Move on an arc around the target so that the camera never passes through the motor.
    const d0 = a.p0.clone().sub(a.q0), d1 = a.p1.clone().sub(a.q1), r = THREE.MathUtils.lerp(d0.length(), d1.length(), s), q = new THREE.Quaternion().setFromUnitVectors(d0.clone().normalize(), d1.clone().normalize());
    c.target.lerpVectors(a.q0, a.q1, s);
    camera.position.copy(d0.normalize().applyQuaternion(new THREE.Quaternion().slerp(q, s)).multiplyScalar(r)).add(c.target);
    if (a.t >= 1) { camera.position.copy(a.p1); anim.current = null; }
    c.update();
  });
  useEffect(() => {
    const c = controls as unknown as Controls | null; if (!c) return; const stop = () => { anim.current = null; };
    c.addEventListener("start", stop); return () => c.removeEventListener("start", stop);
  }, [controls]);
  return null;
}
function Section() {
  useFrame(() => { const s = ui().section; sectionPlane.normal.set(s.axis === "x" ? -1 : 0, 0, s.axis === "z" ? -1 : 0); sectionPlane.constant = s.pos; });
  return null;
}
/** Automatic quality: two slow measurements in a row (below 30 pictures per second) switch to the simpler graphics. */
function Adaptive() {
  const m = useRef({ n: 0, t: 0, bad: 0 });
  useFrame((_, dt) => {
    const u = ui(), k = m.current; if (u.quality !== "auto" || u.slowPc || dt > 0.5) return;
    k.n++; k.t += dt; if (k.t < 2) return;
    k.bad = k.n / k.t < 30 ? k.bad + 1 : 0; k.n = k.t = 0; if (k.bad >= 2) set({ slowPc: true });
  });
  return null;
}
export default function Viewport({ active }: { active: boolean }) {
  const q = useUI((s) => (s.quality === "low" || (s.quality === "auto" && s.slowPc) ? "low" : "high"));
  useEffect(() => { if (new URLSearchParams(location.search).has("debug")) Object.assign(window, { __ema: { engine, ui, set, setView, setVariant, go, configure, shown, registry } }); }, []);
  return (
    <Canvas frameloop={active ? "always" : "never"} shadows={q === "high" ? "percentage" : false} dpr={q === "high" ? [1, 2] : 1} camera={{ fov: 32, near: 0.1, far: 120, position: VIEWS.exterior.pos }}
      gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.95; }}
      onPointerMissed={(e) => { if (e.type === "click") set({ selected: null }); }}>
      <color attach="background" args={["#cfd6d6"]} />
      <hemisphereLight args={["#eaf3f7", "#8b8a80", 0.7]} />
      <directionalLight position={[7, 10, 6]} intensity={2.1} color="#fff5e6" castShadow={q === "high"} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.012}>
        <orthographicCamera attach="shadow-camera" args={[-9, 9, 9, -9, 1, 34]} />
      </directionalLight>
      <directionalLight position={[-6, 3, -7]} intensity={0.8} color="#dcebf5" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#8e9da3"]} />
        <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} color="#f6fbff" />
        <Lightformer form="rect" intensity={2.4} position={[7, 2, 3]} rotation-y={-Math.PI / 2} scale={[8, 4, 1]} color="#fff4e0" />
        <Lightformer form="rect" intensity={1.4} position={[-7, 2, -2]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} color="#dfeaf2" />
        <Lightformer form="rect" intensity={1.6} position={[0, 1, 8]} rotation-y={Math.PI} scale={[6, 3, 1]} color="#ffffff" />
      </Environment>
      <MaterialSync /><Section />
      <Motor />
      <Floor />
      <OrbitControls makeDefault enableDamping dampingFactor={0.12} minDistance={0.8} maxDistance={48} />
      <CameraRig /><Adaptive />
    </Canvas>
  );
}
/** Ground disc that fades out, so that there is no hard horizon. */
function Floor() {
  const off = useUI((s) => !!s.only || s.field);
  const fade = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!, g = x.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, "#fff"); g.addColorStop(0.45, "#999"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  }, []);
  if (off) return null;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -H - 0.245, 0]} receiveShadow raycast={() => null}><circleGeometry args={[17, 64]} /><meshStandardMaterial color="#c9d0d0" roughness={0.95} alphaMap={fade} transparent depthWrite={false} /></mesh>;
}
