import { ThreeEvent } from "@react-three/fiber";
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { set, ui, useUI, visible } from "../store";
import { V3 } from "./geo";

/** One colour per meaning, used in the 3D picture, the charts and the energy chain. */
export const PHASE = ["#dd6b1f", "#2b9a5b", "#7b5cc4"];
export const COLORS = { u: PHASE[0], v: PHASE[1], w: PHASE[2], north: "#c8392b", south: "#2b6cc4", air: "#1ba4c8", torque: "#d9691a", electric: "#2f6fe0", force: "#e8a500" };

type Spec = { c: string; m?: number; r?: number; o?: number; cc?: number; frame?: boolean; lam?: boolean };
const SPECS = {
  frame: { c: "#4a7282", m: 0.05, r: 0.5, cc: 0.25, frame: true },
  frameDark: { c: "#3d6170", m: 0.05, r: 0.55, cc: 0.2, frame: true },
  cover: { c: "#46505a", m: 0.3, r: 0.5, frame: true },
  steel: { c: "#b9c1c6", m: 0.85, r: 0.3 },
  steelDark: { c: "#727c83", m: 0.8, r: 0.42 },
  shaft: { c: "#c6cdd1", m: 0.85, r: 0.25 },
  lamination: { c: "#76828a", m: 0.55, r: 0.5, lam: true },
  rotorIron: { c: "#5f6b73", m: 0.55, r: 0.5, lam: true },
  aluminium: { c: "#d3d8da", m: 0.75, r: 0.36 },
  copper: { c: "#bd7440", m: 0.75, r: 0.36 },
  phaseU: { c: PHASE[0], m: 0.3, r: 0.42 }, phaseV: { c: PHASE[1], m: 0.3, r: 0.42 }, phaseW: { c: PHASE[2], m: 0.3, r: 0.42 },
  liner: { c: "#e6dcc0", r: 0.8 },
  resin: { c: "#8e4632", r: 0.6 },
  carbon: { c: "#262a2d", r: 0.75 },
  brass: { c: "#c99b45", m: 0.85, r: 0.3 },
  rubber: { c: "#23292d", r: 0.85 },
  plastic: { c: "#30383d", r: 0.55 },
  earth: { c: "#c8cf2a", r: 0.6 },
  heater: { c: "#c9472f", r: 0.6 },
  sensor: { c: "#e9eef0", r: 0.5 },
  ceramic: { c: "#efe9d8", r: 0.5 },
  grease: { c: "#c89a2b", m: 0.6, r: 0.35 },
  cabinet: { c: "#cfd5d5", r: 0.55 },
  gap: { c: "#24c3e6", r: 0.3, o: 0.55 },
  rail: { c: "#59646b", m: 0.3, r: 0.6 },
} satisfies Record<string, Spec>;
export type MatName = keyof typeof SPECS;
export type CutKind = "none" | "static" | "rotor";

export const sectionPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
const pool = new Map<string, THREE.MeshPhysicalMaterial>();
const cutActive = (k: CutKind) => { const s = ui().section; return s.on && (k === "static" || (k === "rotor" && s.rotor)); };

function sync(m: THREE.MeshPhysicalMaterial) {
  const { cut, frame, base } = m.userData as { cut: CutKind; frame: boolean; base: number };
  const on = cutActive(cut), o = frame ? ui().frame : base;
  m.clippingPlanes = on ? [sectionPlane] : [];
  (m.userData.uCap as { value: number }).value = on ? 1 : 0;
  m.opacity = o; m.transparent = o < 0.995; m.depthWrite = o > 0.6; m.visible = o > 0.02;
  m.needsUpdate = true;
}
function make(name: MatName, hl: 0 | 1 | 2, cut: CutKind) {
  const key = `${name}|${hl}|${cut}`;
  let m = pool.get(key);
  if (!m) {
    const s: Spec = SPECS[name], uCap = { value: 0 };
    m = new THREE.MeshPhysicalMaterial({ color: s.c, metalness: s.m ?? 0, roughness: s.r ?? 0.6, clearcoat: s.cc ?? 0, side: THREE.DoubleSide, clipShadows: true });
    if (hl) { m.emissive = new THREE.Color(hl === 2 ? "#12a0c4" : "#0c5f78"); m.emissiveIntensity = hl === 2 ? 0.6 : 0.4; }
    m.userData = { cut, frame: !!s.frame, base: s.o ?? 1, uCap };
    /* Solid cut faces: where the plane opens a closed body, the inside of its far wall is drawn as a flat, hatched surface.
       This is exact as long as solids do not touch or overlap, so neighbouring parts keep a small gap. */
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uCap = uCap; sh.uniforms.uCapColor = { value: new THREE.Color(s.c) };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vLz;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLz = position.z;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uCap; uniform vec3 uCapColor; varying float vLz;")
        .replace("#include <color_fragment>", `#include <color_fragment>\n${s.lam ? "{ float w = fwidth(vLz * 34.0); float l = smoothstep(0.32, 0.5, abs(fract(vLz * 34.0) - 0.5)); diffuseColor.rgb *= 1.0 - 0.38 * l * clamp(1.0 - w * 1.6, 0.0, 1.0); }" : ""}`)
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          if (uCap > 0.5 && !gl_FrontFacing) {
            float h = smoothstep(0.42, 0.5, abs(fract((gl_FragCoord.x + gl_FragCoord.y) / 14.0) - 0.5));
            gl_FragColor.rgb = uCapColor * (0.92 - 0.2 * h) + ${hl ? "vec3(0.0, 0.12, 0.16)" : "vec3(0.0)"};
          }`);
    };
    m.customProgramCacheKey = () => (s.lam ? "lam" : "std") + hl;
    sync(m); pool.set(key, m);
  }
  return m;
}
export function MaterialSync() {
  const frame = useUI((s) => s.frame), sec = useUI((s) => s.section);
  useEffect(() => { pool.forEach(sync); }, [frame, sec.on, sec.rotor, sec]);
  return null;
}

const Ctx = createContext<{ id: string | null; cut: CutKind }>({ id: null, cut: "static" });
export const registry = new Map<string, THREE.Object3D>();
/** Skips see-through covers and surfaces removed by the section, so that the visible part behind is picked. */
function pickable(cut: CutKind, e: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) {
  for (let o: THREE.Object3D | null = e.object; o; o = o.parent) if (!o.visible) return false;
  const m = (e.object as THREE.Mesh).material as THREE.Material | undefined;
  if (m?.userData?.frame && ui().frame < 0.6) return false;
  return !(cutActive(cut) && sectionPlane.distanceToPoint(e.point) < 0);
}
/** Selectable component: everything inside is highlighted, hidden and reported together. */
export function Part({ id, children, ...rest }: { id: string; children: React.ReactNode } & Omit<React.ComponentProps<"group">, "id">) {
  const parent = useContext(Ctx), ref = useRef<THREE.Group>(null), shown = useUI((s) => visible(s, id));
  const v = useMemo(() => ({ id, cut: parent.cut }), [id, parent.cut]);
  useEffect(() => { const o = ref.current; if (!o || registry.has(id)) return; registry.set(id, o); return () => { if (registry.get(id) === o) registry.delete(id); }; }, [id]);
  return (
    <group ref={ref} visible={shown} {...rest}
      onClick={(e: ThreeEvent<MouseEvent>) => { if (e.delta > 5 || !pickable(v.cut, e)) return; e.stopPropagation(); set({ selected: id }); }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { if (!pickable(v.cut, e)) return; e.stopPropagation(); set({ hovered: id }); }}
      onPointerOut={() => { if (ui().hovered === id) set({ hovered: null }); }}>
      <Ctx.Provider value={v}>{children}</Ctx.Provider>
    </group>
  );
}
export function Cut({ kind, children }: { kind: CutKind; children: React.ReactNode }) {
  const p = useContext(Ctx), v = useMemo(() => ({ id: p.id, cut: kind }), [p.id, kind]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export function M({ n }: { n: MatName }) {
  const { id, cut } = useContext(Ctx);
  const hl = useUI((s) => (id && s.selected === id ? 2 : id && s.hovered === id ? 1 : 0));
  return <primitive object={make(n, hl as 0 | 1 | 2, cut)} attach="material" dispose={null} />;
}
export function useGeo<T extends THREE.BufferGeometry | THREE.BufferGeometry[]>(f: () => T, deps: React.DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(f, deps);
  useEffect(() => () => { (Array.isArray(g) ? g : [g]).forEach((x) => x.dispose()); }, [g]);
  return g;
}
/** Mesh from a geometry factory. */
export function Geo({ f, n, deps = [], ...p }: { f: () => THREE.BufferGeometry; n: MatName; deps?: React.DependencyList; position?: V3; rotation?: V3 }) {
  const g = useGeo(f, deps);
  return <mesh geometry={g} castShadow receiveShadow {...p}><M n={n} /></mesh>;
}
export const Mesh = ({ g, n }: { g: THREE.BufferGeometry; n: MatName }) => <mesh geometry={g} castShadow receiveShadow><M n={n} /></mesh>;
