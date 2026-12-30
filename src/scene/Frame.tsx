import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { t } from "../i18n";
import { makeMachine } from "../sim/machine";
import { engine, useUI } from "../store";
import { Around, Bearing, Spin, useCfg } from "./bits";
import { EXPLODE as X, H } from "./dims";
import { V3, box, extrude, lathe, merge, polar, ring, rod, tube } from "./geo";
import { Cut, Geo, Part, sectionPlane } from "./mats";

const deg = Math.PI / 180;
/** Ribs all round, except under the terminal box and where the feet join. */
const RIBS = Array.from({ length: 52 }, (_, i) => (i * 360) / 52).filter((a) => !(a > 62 && a < 118) && !(a > 215 && a < 248) && !(a > 292 && a < 325)).filter((a) => a > 13 && a < 347).map((a) => a * deg);

export function Housing() {
  return (
    <>
      <Part id="housing">
        <Geo n="frame" f={() => ring(1.25, 1.38, 3.43)} />
        <Geo n="frame" f={() => box([1.24, 0.24, 1.36], [0, 1.44, 0.55])} />
        <Geo n="frame" f={() => box([0.16, 0.56, 1.0], [1.43, 0, 0])} />
        <Geo n="steelDark" f={() => merge([new THREE.TorusGeometry(0.13, 0.034, 10, 28).rotateY(Math.PI / 2).translate(0, 1.56, -0.85), rod(0.06, 0.1, [0, 1.41, -0.85], "y")])} />
      </Part>
      <Part id="ribs"><Around radius={1.455} n="frame" angles={RIBS} geo={() => extrude([[-0.09, -0.024], [0.085, -0.012], [0.085, 0.012], [-0.09, 0.024]], -1.6, 1.62)} /></Part>
      <Part id="feet">
        {[1, -1].map((s) => [1.08, -1.08].map((z) => {
          const p = ([[0.62, -H], [1.72, -H], [1.72, -1.47], [1.34, -1.42], [1.24, -0.68], [1.02, -0.95], [0.76, -1.17]] as [number, number][]).map(([x, y]) => [x * s, y] as [number, number]);
          return <Geo key={`${s}${z}`} n="frame" f={() => extrude(s > 0 ? p : p.reverse(), z - 0.26, z + 0.26)} />;
        }))}
        <Geo n="steelDark" f={() => merge([1, -1].flatMap((s) => [1.08, -1.08].flatMap((z) => [rod(0.1, 0.02, [s * 1.54, -1.455, z], "y"), rod(0.075, 0.07, [s * 1.54, -1.415, z], "y", 6)])))} />
      </Part>
      <Part id="ground">
        <Geo n="brass" f={() => merge([rod(0.06, 0.12, [1.47, -0.42, 1.25], "x", 6), rod(0.085, 0.02, [1.44, -0.42, 1.25], "x")])} />
        <Geo n="earth" f={() => tube([[1.53, -0.42, 1.25], [1.75, -0.5, 1.28], [1.95, -1.2, 1.3], [2.05, -1.83, 1.3]], 0.035)} />
      </Part>
      <Nameplate />
    </>
  );
}
/** Rating plate with the calculated training values. */
function Nameplate() {
  const { type, poles } = useCfg(), lang = useUI((s) => s.lang);
  const tex = useMemo(() => {
    const m = makeMachine(type, poles), r = m.rated, c = document.createElement("canvas"); c.width = 1024; c.height = 560;
    const x = c.getContext("2d")!; x.fillStyle = "#dfe3e4"; x.fillRect(0, 0, 1024, 560); x.strokeStyle = "#222b30"; x.lineWidth = 6; x.strokeRect(16, 16, 992, 528); x.fillStyle = "#1d262b";
    x.font = "600 54px 'Barlow Semi Condensed', sans-serif"; x.fillText(t("TRAINING MOTOR 3~", "SCHULUNGSMOTOR 3~"), 44, 82);
    x.font = "500 34px 'Barlow Semi Condensed', sans-serif"; x.fillText(t("Fictional ratings", "Fiktive Daten"), 700, 80); x.fillRect(16, 108, 992, 4);
    const f = (v: number, d: number) => v.toFixed(d).replace(".", lang === "de" ? "," : ".");
    const rows = [["400 V", "50 Hz", `${f(m.pn / 1000, 1)} kW`], [`${f(r.i1, 1)} A`, `cos φ ${f(r.pf, 2)}`, `${f(r.n, 0)} ${t("rpm", "1/min")}`], [`${f(m.tn, 0)} N·m`, `η ${f((100 * m.pn) / r.pin, 1)} %`, `${poles} ${t("poles", "Pole")}`], ["IP 55", "IM B3", t("Th. class F", "Th.-Kl. F")]];
    x.font = "500 52px 'Barlow Semi Condensed', sans-serif"; rows.forEach((q, i) => q.forEach((s, j) => x.fillText(s, 44 + j * 335, 188 + i * 104)));
    const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
  }, [type, poles, lang]);
  useEffect(() => () => tex.dispose(), [tex]);
  const cut = useUI((s) => s.section.on);
  return (
    <Part id="nameplate">
      <Geo n="steel" f={() => box([0.02, 0.48, 0.88], [1.52, 0, 0])} />
      <mesh position={[1.532, 0, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.86, 0.47]} /><meshStandardMaterial key={String(cut)} clippingPlanes={cut ? [sectionPlane] : null} map={tex} roughness={0.55} metalness={0.2} /></mesh>
    </Part>
  );
}
export function TerminalBox({ e }: { e: number }) {
  const open = useUI((s) => s.view === "terminal"), heater = useUI((s) => s.options.heater);
  return (
    <group position={[0, e * X.box, 0]}>
      <Part id="terminalBox">
        <Geo n="frameDark" f={() => merge([box([1.3, 0.06, 1.4], [0, 1.59, 0.55]), box([0.06, 0.5, 1.4], [0.62, 1.87, 0.55]), box([0.06, 0.5, 1.4], [-0.62, 1.87, 0.55]), box([1.18, 0.5, 0.06], [0, 1.87, 1.22]), box([1.18, 0.5, 0.06], [0, 1.87, -0.12])])} />
        <group position={open ? [-1.35, 0.35, 0] : [0, e * 0.8, 0]} rotation={[0, 0, open ? 0.5 : 0]}>
          <Geo n="frameDark" f={() => merge([box([1.34, 0.07, 1.44], [0, 2.155, 0.55]), box([1.1, 0.04, 1.2], [0, 2.21, 0.55])])} />
          <Geo n="steelDark" f={() => merge([1, -1].flatMap((s) => [1, -1].map((q) => rod(0.045, 0.05, [s * 0.6, 2.21, 0.55 + q * 0.65], "y", 6))))} />
        </group>
      </Part>
      <Part id="terminals">
        <Geo n="resin" f={() => box([0.86, 0.09, 0.44], [0, 1.68, 0.5])} />
        {(["phaseU", "phaseV", "phaseW"] as const).map((n, i) => (
          <group key={n}>
            <Geo n="brass" f={() => merge([0.38, 0.62].flatMap((z) => [rod(0.026, 0.24, [(i - 1) * 0.27, 1.82, z], "y", 12), rod(0.055, 0.045, [(i - 1) * 0.27, 1.78, z], "y", 6), rod(0.05, 0.02, [(i - 1) * 0.27, 1.75, z], "y")]))} />
            <Geo n={n} f={() => tube([[(i - 1) * 0.27, 1.81, 0.38], [(i - 1) * 0.27, 1.9, 0.26], [(i - 1) * 0.15 + 0.1, 1.86, 0.1], [0.45, 1.84, 0.16 + i * 0.1], [0.7, 1.84, 0.28]], 0.03)} />
          </group>
        ))}
        <Geo n="brass" f={() => box([0.62, 0.02, 0.07], [0, 1.815, 0.62])} />
        <Geo n="earth" f={() => tube([[0.7, 1.82, 0.28], [0.5, 1.75, 0.5], [0.48, 1.68, 0.95]], 0.028)} />
        <Geo n="brass" f={() => rod(0.05, 0.08, [0.48, 1.66, 0.95], "y", 6)} />
        <Geo n="plastic" f={() => box([0.42, 0.1, 0.12], [-0.33, 1.67, 1.02])} />
        <Geo n="sensor" f={() => tube([[-0.42, 1.6, 0.85], [-0.42, 1.72, 0.9], [-0.38, 1.73, 1.0]], 0.012)} />
        {heater && <Geo n="heater" f={() => tube([[-0.2, 1.62, 0.8], [-0.2, 1.72, 0.9], [-0.22, 1.73, 1.0]], 0.014)} />}
      </Part>
      <Part id="cableEntries">
        <Geo n="steel" f={() => merge([rod(0.17, 0.05, [0.675, 1.84, 0.28], "x", 6), rod(0.13, 0.12, [0.75, 1.84, 0.28], "x"), rod(0.15, 0.09, [0.84, 1.84, 0.28], "x", 6), rod(0.1, 0.05, [0.675, 1.82, 0.85], "x", 6), rod(0.085, 0.1, [0.74, 1.82, 0.85], "x")])} />
        <group visible={e < 0.03}>
        <Geo n="rubber" f={() => tube([[0.85, 1.84, 0.28], [1.25, 1.84, 0.28], [1.95, 1.5, 0.28], [2.2, 0.2, 0.28], [2.25, -1.8, 0.28]], 0.095, 60)} />
        <Geo n="rubber" f={() => tube([[0.78, 1.82, 0.85], [1.15, 1.8, 0.85], [1.85, 1.4, 0.8], [2.1, 0.2, 0.7], [2.12, -1.8, 0.65]], 0.045, 60)} />
        </group>
      </Part>
    </group>
  );
}
const SHIELD: [number, number][] = [[1.24, 1.6], [1.24, 1.72], [1.38, 1.72], [1.38, 1.8], [1.28, 1.85], [0.7, 1.96], [0.63, 2.04], [0.26, 2.04], [0.26, 1.94], [0.5, 1.94], [0.5, 1.6], [0.6, 1.6], [0.64, 1.84], [1.17, 1.75], [1.17, 1.6], [1.24, 1.6]];
function Shield({ id }: { id: string }) {
  return (
    <Part id={id}>
      <Geo n="frame" f={() => lathe(SHIELD)} />
      <Geo n="frame" f={() => merge(Array.from({ length: 6 }, (_, i) => box([0.56, 0.05, 0.13], [...polar(0.95, (i * Math.PI) / 3 + 0.52), 1.93] as V3, [0, 0, (i * Math.PI) / 3 + 0.52])))} />
      <Geo n="steelDark" f={() => merge(Array.from({ length: 6 }, (_, i) => rod(0.055, 0.07, [...polar(1.31, (i * Math.PI) / 3), 1.86] as V3, "z", 6)))} />
      <Geo n="steelDark" f={() => merge(Array.from({ length: 4 }, (_, i) => rod(0.035, 0.05, [...polar(0.5, (i * Math.PI) / 2 + 0.78), 2.06] as V3, "z", 6)))} />
      <Geo n="rubber" f={() => ring(0.215, 0.26, 0.09, 1.99)} />
    </Part>
  );
}
function Lubrication({ e }: { e: number }) {
  return (
    <Part id="grease">
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0, e * (s > 0 ? X.shieldD : X.shieldN)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
          <Geo n="grease" f={() => merge([tube([[0, 0.55, 1.99], [0, 0.72, 2.06], [0, 1.0, 1.99], [0, 1.2, 1.98]], 0.03), rod(0.05, 0.05, [0, 1.22, 1.98], "y", 6), new THREE.SphereGeometry(0.035, 12, 8).translate(0, 1.27, 1.98)])} />
          <Geo n="steelDark" f={() => merge([tube([[0, -0.55, 1.99], [0, -0.7, 2.06], [0, -0.95, 2.02]], 0.04), rod(0.06, 0.05, [0, -0.97, 2.02], "y", 6)])} />
        </group>
      ))}
    </Part>
  );
}
export function Ends({ e, slipring }: { e: number; slipring: boolean }) {
  const o = useUI((s) => s.options);
  return (
    <>
      <group position={[0, 0, e * X.shieldD]}>
        <Shield id="shieldDE" />
        {o.flange && (
          <Part id="flange">
            <Geo n="frame" f={() => lathe([[0.62, 2.02], [1.0, 2.0], [1.3, 1.96], [1.75, 1.96], [1.75, 2.1], [1.25, 2.1], [1.25, 2.15], [0.66, 2.15], [0.62, 2.02]])} />
            <Geo n="steelDark" f={() => merge(Array.from({ length: 4 }, (_, i) => rod(0.09, 0.15, [...polar(1.5, (i * Math.PI) / 2 + Math.PI / 4), 2.03] as V3)))} />
          </Part>
        )}
      </group>
      <group position={[0, 0, e * X.bearingD]}><Part id="bearingDE"><group position={[0, 0, 1.77]}><Bearing ri={0.226} ro={0.499} w={0.27} /></group></Part></group>
      <group position={[0, 0, e * X.shieldN]} rotation={[0, Math.PI, 0]}><Shield id="shieldNDE" /></group>
      <group position={[0, 0, e * X.bearingN]}>
        <Part id="bearingNDE"><group position={[0, 0, -1.77]}><Bearing ri={0.226} ro={o.insulated ? 0.475 : 0.499} w={0.27} /></group></Part>
        {o.insulated && <Part id="insulatedBearing"><Geo n="ceramic" f={() => merge([ring(0.476, 0.499, 0.27, -1.77), ring(0.42, 0.476, 0.012, -1.63), ring(0.42, 0.476, 0.012, -1.911)])} /></Part>}
      </group>
      {o.grease && <Lubrication e={e} />}
      <group position={[0, 0, e * X.fan]}>
        <Cut kind="rotor">
          <Part id="fan">
            <Spin>
              <Geo n="plastic" f={() => merge([ring(0.181, 0.32, 0.36, -2.32), lathe([[0.3, -2.2], [0.72, -2.16], [1.18, -2.12], [1.18, -2.09], [0.72, -2.12], [0.3, -2.15], [0.3, -2.2]])])} />
              <Around count={9} radius={0.76} z={-2.32} n="plastic" geo={() => new THREE.BoxGeometry(0.86, 0.03, 0.34)} />
            </Spin>
          </Part>
        </Cut>
      </group>
      <group position={[0, 0, e * X.cover]}>
        <Part id="fanCover">
          <Geo n="cover" f={() => lathe([[1.56, -1.66], [1.585, -1.66], [1.585, -2.66], [1.44, -2.84], [1.22, -2.86], [1.22, -2.83], [1.42, -2.81], [1.56, -2.65], [1.56, -1.66]])} />
          <Geo n="cover" deps={[slipring]} f={() => merge([...[0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.22].map((r) => new THREE.TorusGeometry(r, 0.013, 6, 72).translate(0, 0, -2.845)), ...Array.from({ length: 4 }, (_, i) => box([2.48, 0.03, 0.03], [0, 0, -2.845], [0, 0, (i * Math.PI) / 4])).slice(0, slipring ? 0 : 4), ...(slipring ? Array.from({ length: 8 }, (_, i) => box([0.9, 0.03, 0.03], [...polar(0.79, (i * Math.PI) / 4), -2.845] as V3, [0, 0, (i * Math.PI) / 4])) : [])])} />
          <Geo n="cover" f={() => merge([45, 135, 225, 315].map((a) => box([0.2, 0.1, 0.12], [...polar(1.47, a * deg), -1.76] as V3, [0, 0, a * deg])))} />
        </Part>
      </group>
      {o.encoder && !slipring && (
        <group position={[0, 0, e * X.encoder]}>
          <Part id="encoder">
            <Spin><Geo n="shaft" f={() => rod(0.07, 0.55, [0, 0, -2.75])} /></Spin>
            <Geo n="plastic" f={() => merge([ring(0.09, 0.36, 0.06, -2.9), ring(0.08, 0.3, 0.34, -3.1), rod(0.3, 0.03, [0, 0, -3.285])])} />
            <Geo n="rubber" f={() => tube([[0, -0.3, -3.1], [0, -0.55, -3.15], [0.2, -1.2, -3.3], [0.5, -1.82, -3.3]], 0.04)} />
          </Part>
        </group>
      )}
    </>
  );
}
/** Stationary part of the slip-ring system: enclosure, brush holders and the conceptual external resistor. */
export function SlipRingGear({ e }: { e: number }) {
  return (
    <group position={[0, 0, e * X.slip]}>
      <Part id="slipRingHousing">
        <Geo n="frameDark" f={() => lathe([[0.84, -3.08], [0.92, -3.08], [0.92, -4.12], [0, -4.12], [0, -4.06], [0.86, -4.06], [0.86, -3.14], [0.3, -3.14], [0.3, -3.08], [0.84, -3.08]])} />
        <Geo n="cover" f={() => merge([1, -1].flatMap((s) => [-0.32, 0.32].map((y) => box([0.04, 0.1, 0.96], [s * 1.02, y, -3.3], [0, 0, 0]))).concat([40, 140, 220, 320].map((a) => box([0.1, 0.1, 0.4], [...polar(0.92, a * deg), -2.98] as V3, [0, 0, a * deg]))))} />
      </Part>
      <Part id="brushes">
        <Geo n="steelDark" f={() => merge([rod(0.03, 0.86, [-0.12, 0.66, -3.6]), rod(0.03, 0.86, [-0.12, -0.66, -3.6])])} />
        {[0, 1, 2].map((i) => [1, -1].map((s) => (
          <group key={`${i}${s}`}>
            <Geo n="carbon" f={() => box([0.12, 0.17, 0.08], [0, s * 0.444, -3.36 - i * 0.2])} />
            <Geo n="brass" f={() => merge([box([0.02, 0.2, 0.12], [0.075, s * 0.52, -3.36 - i * 0.2]), box([0.02, 0.2, 0.12], [-0.075, s * 0.52, -3.36 - i * 0.2]), box([0.18, 0.02, 0.12], [-0.03, s * 0.63, -3.36 - i * 0.2])])} />
          </group>
        )))}
        {(["phaseU", "phaseV", "phaseW"] as const).map((n, i) => <Geo key={n} n={n} f={() => tube([[0, 0.55, -3.36 - i * 0.2], [0.2, 0.68, -3.36 - i * 0.2], [0.55, 0.5, -3.4 - i * 0.15], [0.84, 0.1 * (i - 1), -3.6]], 0.02)} />)}
      </Part>
      <Resistor />
    </group>
  );
}
function Resistor() {
  const glow = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6b5a4e", emissive: "#ff5a14", emissiveIntensity: 0, roughness: 0.6 }), []);
  const coil = useMemo(() => merge(Array.from({ length: 15 }, (_, i) => box([0.62, 0.42, 0.018], [0, 0, (i - 7) * 0.075]))), []);
  useUI((s) => s.tick);
  glow.emissiveIntensity = Math.min(2.2, engine.op.pext / (0.8 * engine.machine.pn));
  return (
    <Part id="rotorResistor">
      <group position={[2.9, -0.85, -3.6]}>
        <Geo n="cabinet" f={() => merge([box([0.9, 0.06, 1.4], [0, 0.95, 0]), box([0.9, 0.06, 1.4], [0, -0.97, 0]), ...[1, -1].flatMap((x) => [1, -1].map((z) => box([0.07, 1.9, 0.07], [x * 0.41, 0, z * 0.66]))), box([0.86, 1.86, 0.03], [0, 0, 0.67])])} />
        {[0.6, 0, -0.6].map((y) => <mesh key={y} geometry={coil} material={glow} position={[0, y, 0]} castShadow />)}
        {(["phaseU", "phaseV", "phaseW"] as const).map((n, i) => <Geo key={n} n={n} f={() => tube([[-2.0, 0.85 + 0.1 * (i - 1), 0], [-1.5, 0.75 + 0.1 * (i - 1), 0.1 * i], [-0.9, 0.3 - i * 0.3, 0.1 * i], [-0.32, 0.6 - i * 0.6, 0.1 * i]], 0.04)} />)}
      </group>
    </Part>
  );
}
export const Rails = () => <Geo n="rail" f={() => merge([1, -1].map((s) => box([0.6, 0.24, 3.4], [s * 1.5, -H - 0.121, 0])))} />;
