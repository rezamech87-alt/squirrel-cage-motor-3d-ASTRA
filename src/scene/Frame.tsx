import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { t } from "../i18n";
import { VARIANTS } from "../data/variants";
import { engine, shown, useUI } from "../store";
import { Around, Bearing, Spin, useCfg } from "./bits";
import { BRG, EXPLODE as X, FOOT, H } from "./dims";
import { V3, box, extrude, lathe, merge, polar, ring, rod, tube } from "./geo";
import { Cut, Geo, Part, sectionPlane } from "./mats";

const deg = Math.PI / 180;
/** Ribs all round, except under the terminal box and where the feet join. */
const RIBS = Array.from({ length: 52 }, (_, i) => (i * 360) / 52).filter((a) => !(a > 62 && a < 118) && !(a > 215 && a < 248) && !(a > 292 && a < 325)).filter((a) => a > 13 && a < 347).map((a) => a * deg);

export function Housing({ feet, ex }: { feet: boolean; ex: boolean }) {
  return (
    <>
      <Part id="housing">
        <Geo n="frame" f={() => ring(1.25, 1.38, 3.43)} />
        <Geo n="frame" f={() => box([1.24, 0.24, 1.36], [0, 1.44, 0.55])} />
        <Geo n="frame" f={() => box([0.16, 0.56, 1.0], [1.43, 0, 0])} />
      </Part>
      <Part id="liftingEye">
        <Geo n="steelDark" f={() => merge([new THREE.TorusGeometry(0.13, 0.034, 10, 28).rotateY(Math.PI / 2).translate(0, 1.56, -0.85), rod(0.06, 0.1, [0, 1.41, -0.85], "y")])} />
      </Part>
      <Part id="ribs"><Around radius={1.455} n="frame" angles={RIBS} geo={() => extrude([[-0.09, -0.024], [0.085, -0.012], [0.085, 0.012], [-0.09, 0.024]], -1.6, 1.62)} /></Part>
      {ex && <Part id="flamepath"><Geo n="steelDark" f={() => merge([1, -1].flatMap((z) => Array.from({ length: 12 }, (_, i) => rod(0.05, 0.08, [...polar(1.31, (i * Math.PI) / 6 + 0.26), z * 1.86] as V3, "z", 6))))} /><Geo n="frameDark" f={() => merge([ring(1.24, 1.44, 0.16, 1.63), ring(1.24, 1.44, 0.16, -1.63)])} /></Part>}
      {feet && <Part id="feet">
        {[1, -1].map((s) => [FOOT.front, FOOT.rear].map((z) => {
          const p = ([[0.62, -H], [1.6, -H], [1.6, -1.46], [1.12, -1.43], [1.11, -0.83], [0.92, -1.01], [0.7, -1.18]] as [number, number][]).map(([x, y]) => [x * s, y] as [number, number]);
          return <Geo key={`${s}${z}`} n="frame" f={() => extrude(s > 0 ? p : p.reverse(), Math.max(z - 0.22, -1.74), z + 0.22)} />;
        }))}
        <Geo n="steelDark" f={() => merge([1, -1].flatMap((s) => [FOOT.front, FOOT.rear].flatMap((z) => [rod(0.12, 0.03, [s * FOOT.x, -1.428, z], "y"), rod(0.095, 0.08, [s * FOOT.x, -1.375, z], "y", 6)])))} />
      </Part>}
      <Part id="ground">
        <Geo n="brass" f={() => merge([rod(0.06, 0.12, [1.47, -0.42, 1.25], "x", 6), rod(0.085, 0.02, [1.44, -0.42, 1.25], "x")])} />
        <Geo n="earth" f={() => tube([[1.53, -0.42, 1.25], [1.75, -0.5, 1.28], [1.95, -1.2, 1.3], [2.05, -1.83, 1.3]], 0.035)} />
      </Part>
      <Nameplate p={[1.52, 0, 0]} />
    </>
  );
}
/** Rating plate with the calculated training values. */
export function Nameplate({ p }: { p: V3 }) {
  const cfg = useCfg(), { poles, pn, un, cage } = cfg, lang = useUI((s) => s.lang), variant = useUI((s) => s.variant), mount = useUI((s) => s.mount);
  const tex = useMemo(() => {
    const m = engine.machine, V = VARIANTS[variant], r = m.rated, c = document.createElement("canvas"); c.width = 1024; c.height = 560;
    const x = c.getContext("2d")!; x.fillStyle = "#dfe3e4"; x.fillRect(0, 0, 1024, 560); x.strokeStyle = "#222b30"; x.lineWidth = 6; x.strokeRect(16, 16, 992, 528); x.fillStyle = "#1d262b";
    x.font = "600 54px 'Barlow Semi Condensed', sans-serif"; x.fillText(t("TRAINING MOTOR 3~", "SCHULUNGSMOTOR 3~"), 44, 82);
    x.font = "500 34px 'Barlow Semi Condensed', sans-serif"; x.fillText(t("Fictional ratings", "Fiktive Daten"), 700, 80); x.fillRect(16, 108, 992, 4);
    const f = (v: number, d: number) => v.toFixed(d).replace(".", lang === "de" ? "," : ".");
    const rows = [[`${un} V`, "50 Hz", `${f(pn / 1000, pn < 1e5 && pn % 1000 ? 1 : 0)} kW`], [`${f(r.i1, 1)} A`, `cos φ ${f(r.pf, 2)}`, `${f(r.n, 0)} ${t("rpm", "1/min")}`], [`${f(m.tn, 0)} N·m`, `η ${f((100 * m.pn) / r.pin, 1)} %`, `${poles} ${t("poles", "Pole")}`], [`${V.ip} ${V.ic}`, `IM ${mount}`, t("Th. class F", "Th.-Kl. F")]];
    x.font = "500 52px 'Barlow Semi Condensed', sans-serif"; rows.forEach((q, i) => q.forEach((s, j) => x.fillText(s, 44 + j * 335, 188 + i * 104)));
    const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
  }, [poles, pn, un, cage, lang, variant, mount]);
  useEffect(() => () => tex.dispose(), [tex]);
  const cut = useUI((s) => s.section.on);
  return (
    <Part id="nameplate">
      <group position={p}><Geo n="steel" f={() => box([0.02, 0.48, 0.88], [0, 0, 0])} />
      <mesh position={[0.012, 0, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.86, 0.47]} /><meshStandardMaterial key={String(cut)} clippingPlanes={cut ? [sectionPlane] : null} map={tex} roughness={0.55} metalness={0.2} /></mesh></group>
    </Part>
  );
}
export function TerminalBox({ e, mv, cables }: { e: number; mv: boolean; cables: boolean }) {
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
        {mv ? (["phaseU", "phaseV", "phaseW"] as const).map((n, i) => (
          <group key={n} position={[(i - 1) * 0.36, 0, 0.5]}>
            <Geo n="ceramic" f={() => lathe(BUSHING).rotateX(-Math.PI / 2).translate(0, 1.62, 0)} />
            <Geo n="brass" f={() => merge([rod(0.035, 0.16, [0, 1.98, 0], "y", 12), rod(0.07, 0.05, [0, 1.96, 0], "y", 6)])} />
            <Geo n={n} f={() => tube([[0, 1.98, 0], [0.05, 2.05, -0.1], [0.3 - (i - 1) * 0.3, 2.02, -0.2], [0.7 - (i - 1) * 0.36, 1.84, -0.22]], 0.045)} />
          </group>
        )) : <>
        <Geo n="resin" f={() => box([0.86, 0.09, 0.44], [0, 1.68, 0.5])} />
        {(["phaseU", "phaseV", "phaseW"] as const).map((n, i) => (
          <group key={n}>
            <Geo n="brass" f={() => merge([0.38, 0.62].flatMap((z) => [rod(0.026, 0.24, [(i - 1) * 0.27, 1.82, z], "y", 12), rod(0.055, 0.045, [(i - 1) * 0.27, 1.78, z], "y", 6), rod(0.05, 0.02, [(i - 1) * 0.27, 1.75, z], "y")]))} />
            <Geo n={n} f={() => tube([[(i - 1) * 0.27, 1.81, 0.38], [(i - 1) * 0.27, 1.9, 0.26], [(i - 1) * 0.15 + 0.1, 1.86, 0.1], [0.45, 1.84, 0.16 + i * 0.1], [0.7, 1.84, 0.28]], 0.03)} />
          </group>
        ))}
        <Geo n="brass" f={() => box([0.62, 0.02, 0.07], [0, 1.815, 0.62])} />
        </>}
        <Geo n="earth" f={() => tube([[0.7, 1.82, 0.28], [0.5, 1.75, 0.5], [0.48, 1.68, 0.95]], 0.028)} />
        <Geo n="brass" f={() => rod(0.05, 0.08, [0.48, 1.66, 0.95], "y", 6)} />
        <Geo n="plastic" f={() => box([0.42, 0.1, 0.12], [-0.33, 1.67, 1.02])} />
        <Geo n="sensor" f={() => tube([[-0.42, 1.6, 0.85], [-0.42, 1.72, 0.9], [-0.38, 1.73, 1.0]], 0.012)} />
        {heater && <Geo n="heater" f={() => tube([[-0.2, 1.62, 0.8], [-0.2, 1.72, 0.9], [-0.22, 1.73, 1.0]], 0.014)} />}
      </Part>
      <Part id="cableEntries">
        <Geo n="steel" f={() => merge([rod(0.17, 0.05, [0.675, 1.84, 0.28], "x", 6), rod(0.13, 0.12, [0.75, 1.84, 0.28], "x"), rod(0.15, 0.09, [0.84, 1.84, 0.28], "x", 6), rod(0.1, 0.05, [0.675, 1.82, 0.85], "x", 6), rod(0.085, 0.1, [0.74, 1.82, 0.85], "x")])} />
        <group visible={cables && e < 0.03}>
        <Geo n="rubber" f={() => tube([[0.85, 1.84, 0.28], [1.25, 1.84, 0.28], [1.95, 1.5, 0.28], [2.2, 0.2, 0.28], [2.25, -1.8, 0.28]], 0.095, 60)} />
        <Geo n="rubber" f={() => tube([[0.78, 1.82, 0.85], [1.15, 1.8, 0.85], [1.85, 1.4, 0.8], [2.1, 0.2, 0.7], [2.12, -1.8, 0.65]], 0.045, 60)} />
        </group>
      </Part>
    </group>
  );
}
/** Ribbed insulator: the sheds lengthen the path for creepage currents. */
const BUSHING: [number, number][] = [[0, 0], [0.1, 0], [0.1, 0.06], [0.15, 0.08], [0.1, 0.11], [0.1, 0.15], [0.14, 0.17], [0.09, 0.2], [0.09, 0.24], [0.12, 0.26], [0.07, 0.29], [0.07, 0.32], [0, 0.32], [0, 0]];
const SHIELD: [number, number][] = [[1.24, 1.6], [1.24, 1.72], [1.38, 1.72], [1.38, 1.8], [1.28, 1.85], [0.7, 1.96], [0.63, 2.04], [0.26, 2.04], [0.26, 1.94], [0.5, 1.94], [0.5, 1.6], [0.6, 1.6], [0.64, 1.84], [1.17, 1.75], [1.17, 1.6], [1.24, 1.6]];
function Shield({ id }: { id: string }) {
  return (
    <>
    <Part id={id}>
      <Geo n="frame" f={() => lathe(SHIELD)} />
      <Geo n="frame" f={() => merge(Array.from({ length: 6 }, (_, i) => box([0.56, 0.05, 0.13], [...polar(0.95, (i * Math.PI) / 3 + 0.52), 1.93] as V3, [0, 0, (i * Math.PI) / 3 + 0.52])))} />
      <Geo n="steelDark" f={() => merge(Array.from({ length: 6 }, (_, i) => rod(0.055, 0.07, [...polar(1.31, (i * Math.PI) / 3), 1.86] as V3, "z", 6)))} />
    </Part>
    <Part id="bearingHousing"><Geo n="steelDark" f={() => merge([...Array.from({ length: 4 }, (_, i) => rod(0.035, 0.05, [...polar(0.5, (i * Math.PI) / 2 + 0.78), 2.07] as V3, "z", 6)), lathe([[0.275, 1.58], [0.49, 1.58], [0.49, 1.625], [0.275, 1.6], [0.275, 1.58]])])} /></Part>
    <Part id="shaftSeals"><Geo n="rubber" f={() => ring(0.215, 0.258, 0.09, 1.99)} /></Part>
    </>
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
/** Fan that turns with the shaft, or with its own small motor at constant speed. */
const own = () => -((shown.own += shown.dt * 2.4) % 6283);
export function Ends({ e, flange, fan, separate, sleeve, box: boxed }: { e: number; flange: boolean; fan: boolean; separate: boolean; sleeve: boolean; box: boolean }) {
  const o = useUI((s) => s.options);
  return (
    <>
      <group position={[0, 0, e * X.shieldD]}>
        {!boxed && <Shield id="shieldDE" />}
        {flange && (
          <Part id="flange">
            <Geo n="frame" f={() => lathe([[0.62, 2.02], [1.0, 2.0], [1.3, 1.96], [1.75, 1.96], [1.75, 2.1], [1.25, 2.1], [1.25, 2.15], [0.66, 2.15], [0.62, 2.02]])} />
            <Geo n="steelDark" f={() => merge(Array.from({ length: 4 }, (_, i) => rod(0.09, 0.15, [...polar(1.5, (i * Math.PI) / 2 + Math.PI / 4), 2.03] as V3)))} />
          </Part>
        )}
      </group>
      {!sleeve && <><group position={[0, 0, e * X.bearingD]}><Part id="bearingDE"><group position={[0, 0, 1.77]}><Bearing ri={BRG.ri + 0.001} ro={BRG.ro - 0.001} w={BRG.w} /></group></Part></group>
      <group position={[0, 0, e * X.shieldN]} rotation={[0, Math.PI, 0]}>{!boxed && <Shield id="shieldNDE" />}</group>
      <group position={[0, 0, e * X.bearingN]}>
        <Part id="bearingNDE"><group position={[0, 0, -1.77]}><Bearing ri={BRG.ri + 0.001} ro={o.insulated ? 0.475 : BRG.ro - 0.001} w={BRG.w} /></group></Part>
        {o.insulated && <Part id="insulatedBearing"><Geo n="ceramic" f={() => merge([ring(0.476, 0.499, 0.25, -1.77), ring(0.42, 0.476, 0.012, -1.638), ring(0.42, 0.476, 0.012, -1.902)])} /></Part>}
      </group>
      {boxed && [1, -1].map((s) => <group key={s} position={[0, 0, e * (s > 0 ? X.shieldD : X.shieldN)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><Part id={s > 0 ? "shieldDE" : "shieldNDE"}><Geo n="frameDark" f={() => lathe([[0.5, 1.6], [0.62, 1.6], [0.66, 1.9], [0.6, 2.04], [0.26, 2.04], [0.26, 1.94], [0.5, 1.94], [0.5, 1.6]])} /></Part></group>)}</>}
      {o.grease && !boxed && <Lubrication e={e} />}
      {!fan && <EndCap e={e} />}
      {o.groundBrush && <GroundBrush e={e} />}
      {fan && <><group position={[0, 0, e * X.fan]}>
        <Cut kind="rotor">
          <Part id={separate ? "forcedFan" : "fan"}>
            <Spin a={separate ? own : undefined}>
              <Geo n="plastic" f={() => merge([ring(0.181, 0.32, 0.36, -2.32), lathe([[0.3, -2.2], [0.72, -2.16], [1.18, -2.12], [1.18, -2.09], [0.72, -2.12], [0.3, -2.15], [0.3, -2.2]])])} />
              <Around count={9} radius={0.76} z={-2.32} n="plastic" geo={() => new THREE.BoxGeometry(0.86, 0.03, 0.34)} />
            </Spin>
          </Part>
        </Cut>
      </group>
      <group position={[0, 0, e * X.cover]}>
        <Part id="fanCover">
          <Geo n="cover" f={() => lathe([[1.56, -1.76], [1.585, -1.76], [1.585, -2.66], [1.44, -2.84], [1.22, -2.86], [1.22, -2.83], [1.42, -2.81], [1.56, -2.65], [1.56, -1.76]])} />
          <Geo n="cover" f={() => merge([...[0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.22].map((r) => new THREE.TorusGeometry(r, 0.013, 6, 72).translate(0, 0, -2.845)), ...Array.from({ length: 4 }, (_, i) => box([2.48, 0.03, 0.03], [0, 0, -2.845], [0, 0, (i * Math.PI) / 4]))])} />
          <Geo n="cover" f={() => merge([45, 135, 225, 315].map((a) => box([0.2, 0.1, 0.12], [...polar(1.47, a * deg), -1.76] as V3, [0, 0, a * deg])))} />
        </Part>
        {separate && <Part id="fanMotor"><Geo n="frameDark" f={() => merge([rod(0.36, 0.6, [0, 0, -3.18]), rod(0.4, 0.05, [0, 0, -2.88]), box([0.3, 0.2, 0.3], [0, 0.42, -3.15])])} /><Geo n="cover" f={() => ring(0.1, 0.38, 0.14, -3.55)} /></Part>}
      </group></>}
      {o.encoder && fan && !separate && (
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
function EndCap({ e }: { e: number }) {
  return <group position={[0, 0, e * X.cover]}><Part id="endCap"><Geo n="frameDark" f={() => lathe([[0, -2.34], [0.42, -2.3], [0.52, -2.08], [0.46, -2.08], [0.38, -2.25], [0, -2.28], [0, -2.34]])} /></Part></group>;
}
/** Carbon brush with holder that leads shaft voltage to earth past the bearing. */
function GroundBrush({ e }: { e: number }) {
  return <group position={[0, 0, e * X.shieldD]}><Part id="groundBrush"><Geo n="carbon" f={() => box([0.09, 0.16, 0.07], [0, 0.295, 2.2])} /><Geo n="brass" f={() => merge([box([0.13, 0.12, 0.11], [0, 0.42, 2.2]), box([0.13, 0.05, 0.2], [0, 0.5, 2.12])])} /><Geo n="earth" f={() => tube([[0, 0.48, 2.2], [0.15, 0.62, 2.16], [0.35, 0.7, 2.08]], 0.02)} /></Part></group>;
}
export const Rails = () => <Geo n="rail" f={() => merge([1, -1].map((s) => box([0.56, 0.24, 3.6], [s * FOOT.x, -H - 0.121, 0])))} />;
