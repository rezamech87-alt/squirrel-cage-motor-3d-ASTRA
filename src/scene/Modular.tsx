import { Flow, Spin, airSpeed, waterSpeed } from "./bits";
import { EXPLODE as X, H } from "./dims";
import { V3, box, extrude, merge, polar, ring, rod, tube } from "./geo";
import { COLORS, Cut, Geo, Part } from "./mats";
import { Nameplate } from "./Frame";

const W = 1.56, T = 0.06, ZE = 1.72, TOP = 1.46;
const circle = (r: number, n = 72): [number, number][] => Array.from({ length: n }, (_, i) => polar(r, (i / n) * Math.PI * 2));
/** Welded box frame for the modular and the open motor. The stator core sits in ring ribs. */
export function BoxFrame({ open, e }: { open: boolean; e: number }) {
  const slats = (x: number) => Array.from({ length: 9 }, (_, i) => box([0.03, 0.1, 0.62], [x, -1.0 + i * 0.13, 0], [0, 0, x > 0 ? 0.6 : -0.6]));
  return (
    <>
      <Part id="housing">
        <Geo n="frame" f={() => merge([box([2 * W, T, 2 * ZE], [0, -H + 0.23, 0]), ...[1, -1].flatMap((s) => (open ? [box([T, 1.33, 2 * ZE], [s * W, 0.79, 0]), box([T, 0.24, 2 * ZE], [s * W, -1.22, 0]), box([T, 1.2, 1.36], [s * W, -0.49, 1.03]), box([T, 1.2, 1.36], [s * W, -0.49, -1.03])] : [box([T, 2.77, 2 * ZE], [s * W, 0.045, 0])])), ...(open ? [box([2 * W, T, 2 * ZE], [0, TOP, 0])] : [box([2 * W, T, 0.5], [0, TOP, 0]), box([0.3, T, 2 * ZE], [1.38, TOP, 0]), box([0.3, T, 2 * ZE], [-1.38, TOP, 0])])])} />
        <Geo n="frameDark" f={() => merge([-0.75, 0, 0.75].map((z) => extrude([[-1.52, -1.3], [1.52, -1.3], [1.52, 1.4], [-1.52, 1.4]], z - 0.03, z + 0.03, [circle(1.25)])))} />
        {open && <Geo n="cover" f={() => merge([...slats(W + 0.02), ...slats(-W - 0.02)])} />}
      </Part>
      <Part id="liftingEye">
        <Geo n="steelDark" f={() => merge([1, -1].flatMap((s) => [1, -1].map((z) => ring(0.05, 0.1, 0.05).rotateY(Math.PI / 2).translate(s * (W + 0.06), 1.2, z * 1.4))))} />
      </Part>
      <Part id="feet"><Geo n="frame" f={() => merge([1, -1].flatMap((s) => [box([0.42, 0.1, 2 * ZE], [s * 1.62, -H + 0.05, 0]), ...[1.4, 0, -1.4].map((z) => box([0.3, 0.32, 0.05], [s * 1.68, -H + 0.2, z]))]))} />
        <Geo n="steelDark" f={() => merge([1, -1].flatMap((s) => [1.05, -1.05].map((z) => rod(0.08, 0.08, [s * 1.72, -H + 0.14, z], "y", 6))))} /></Part>
      {[1, -1].map((s) => <group key={s} position={[0, 0, e * (s > 0 ? X.shieldD : X.shieldN)]}><Part id={s > 0 ? "shieldDE" : "shieldNDE"}>
        <Geo n="frame" f={() => extrude([[-W, -1.34], [W, -1.34], [W, 1.46], [-W, 1.46]], s > 0 ? ZE + 0.005 : -ZE - 0.065, s > 0 ? ZE + 0.065 : -ZE - 0.005, [circle(0.62)])} />
        <Geo n="frame" f={() => merge([0.6, 2.54, 3.74, 5.68].map((a) => box([0.75, 0.05, 0.1], [...polar(1.05, a), s * (ZE + 0.11)] as V3, [0, 0, a])))} /></Part></group>)}
      <Part id="innerFan"><Cut kind="rotor"><Spin><Geo n="plastic" f={() => merge([ring(0.271, 0.4, 0.2, -1.55), ...Array.from({ length: 10 }, (_, i) => box([0.52, 0.025, 0.18], [...polar(0.64, (i * Math.PI) / 5), -1.55] as V3, [0, 0, (i * Math.PI) / 5]))])} /></Spin></Cut></Part>
      <Part id="ground"><Geo n="brass" f={() => rod(0.06, 0.12, [W + 0.08, -1.1, 1.5], "x", 6)} /></Part>
      <Nameplate p={[W + 0.045, 0.5, -1.1]} />
    </>
  );
}
/** Heat exchanger on top. Internal air circulates through the motor; external air or water runs inside the tubes. */
export function Cooler({ water, e }: { water: boolean; e: number }) {
  const rows = [1.78, 2.0, 2.22, 2.44, 2.66], cols = [-1.1, -0.82, -0.54, -0.26, 0.02, 0.3, 0.58, 0.86, 1.12];
  return (
    <group position={[0, e * X.cooler, 0]}>
      <Part id="cooler">
        <Geo n="frame" f={() => merge([...[1, -1].map((s) => box([T, 1.4, 2 * ZE], [s * 1.46, 2.2, 0])), box([2.98, T, 2 * ZE], [0, 2.93, 0])])} />
        <Geo n="frameDark" f={() => merge([1, -1].map((s) => extrude([[-1.42, 1.53], [1.42, 1.53], [1.42, 2.89], [-1.42, 2.89]], s * 1.6 - 0.03, s * 1.6 + 0.03, rows.flatMap((y) => cols.map((x) => circle(0.061, 10).map(([a, b]) => [a + x, b + y] as [number, number]))))))} />
      </Part>
      <Part id="coolerTubes"><Geo n={water ? "copper" : "aluminium"} f={() => merge(rows.flatMap((y) => cols.map((x) => new Tube(x, y).g)))} /></Part>
      {water ? <Part id="waterPipes">
        <Geo n="frameDark" f={() => merge([box([2.9, 1.36, 0.26], [0, 2.2, -1.88]), box([2.9, 1.36, 0.2], [0, 2.2, 1.85])])} />
        <Geo n="steel" f={() => merge([0.7, -0.7].flatMap((x) => [rod(0.17, 0.5, [x, 2.2, -2.26]), ring(0.17, 0.29, 0.06, -2.5).translate(x, 2.2, 0)]))} />
      </Part> : <Part id="airDuct"><Geo n="cover" f={() => merge([box([2.7, 0.06, 0.95], [0, 2.93, -2.2]), box([2.7, 1.6, 0.05], [0, 2.15, -2.7]), ...[1, -1].map((s) => box([0.05, 1.6, 0.95], [s * 1.33, 2.15, -2.2]))])} /></Part>}
    </group>
  );
}
class Tube { g; constructor(x: number, y: number) { this.g = ring(0.044, 0.058, 3.3, 0, 12).translate(x, y, 0); } }

/** Warm inner air (light) and outer coolant (cyan or blue) are two separate circuits. */
export function CoolantFlow({ kind }: { kind: "IC611" | "IC81W" | "IC01" }) {
  const inner: V3[][] = [1, -1].map((s) => [[s * 0.9, 1.7, 0.2], [s * 1.0, 1.5, 1.0], [s * 1.05, 1.1, 1.55], [s * 0.9, 0.3, 1.5], [s * 0.45, 0.2, 1.3], [s * 1.38, 0.4, 0.4], [s * 1.38, 0.3, -1.0], [s * 0.9, 0.6, -1.6], [s * 0.8, 1.5, -1.2], [s * 0.7, 2.1, -0.9], [s * 0.9, 1.9, 0.0]]);
  if (kind === "IC01") return <>{[1, -1].flatMap((s) => [-0.8, -0.4, 0].map((y, i) => <Flow front key={`${s}${i}`} color={COLORS.air} r={0.025} speed={airSpeed} pts={[[s * 3, y, 2.4 - i * 0.3], [s * 1.2, y, 1.6], [s * 0.8, y * 0.5 + 0.2, 1.4], [s * 1.38, y * 0.4, 0.3], [s * 1.3, y * 0.6, -1.2], [s * 1.4, y - 0.2, -0.3], [s * 2.2, y - 0.3, 0], [s * 3.1, y - 0.4, 0.1]]} />))}</>;
  return <>
    {inner.map((p, i) => <Flow front key={i} color="#e8875a" r={0.03} speed={airSpeed} pts={p} />)}
    {kind === "IC611" ? [-0.82, -0.26, 0.3, 0.86].map((x, i) => <Flow front key={x} color={COLORS.air} r={0.035} speed={airSpeed} pts={[[x * 0.6, -0.2, -4], [x * 0.5, 0.2, -2.9], [x, 1.3, -2.3], [x, 2 + (i % 2) * 0.44, -2.2], [x, 2 + (i % 2) * 0.44, -1.6], [x, 2 + (i % 2) * 0.44, 1.7], [x, 2 + (i % 2) * 0.44, 3]]} />)
      : [2.0, 2.44].map((y) => <Flow front key={y} color="#2b7fe0" r={0.04} speed={waterSpeed} pts={[[0.7, 2.2, -4], [0.7, 2.2, -2.4], [0.58, y, -1.6], [0.58, y, 1.5], [0.4, y, 1.86], [-0.4, y, 1.86], [-0.54, y, 1.5], [-0.54, y, -1.6], [-0.7, 2.2, -2.4], [-0.7, 2.2, -4]]} />)}
  </>;
}
/** Sleeve bearing: the shaft floats on an oil film drawn along by its rotation. */
export function SleeveBearing({ z, id, e }: { z: number; id: "bearingDE" | "bearingNDE"; e: number }) {
  const s = Math.sign(z);
  return (
    <group position={[0, 0, e * (s > 0 ? X.bearingD : X.bearingN)]}><group position={[0, 0, z]}>
      <Part id={id}>
        <Geo n="frameDark" f={() => merge([ring(0.36, 0.6, 0.62), box([0.9, 0.34, 0.56], [0, -0.7, 0])])} />
        <Geo n="brass" f={() => ring(0.246, 0.345, 0.5)} />
        <Geo n="steelDark" f={() => merge([1, -1].map((x) => rod(0.05, 0.16, [x * 0.5, 0.66, 0], "y", 6)).concat([rod(0.08, 0.06, [0, 0.62, 0], "y", 8)]))} />
      </Part>
      <Part id="oil"><Geo n="grease" f={() => merge([ring(0.4, 0.425, 0.05), box([0.7, 0.16, 0.4], [0, -0.76, 0]).scale(0.98, 1, 0.98)])} /><Geo n="grease" f={() => tube([[0.45, -0.78, 0], [0.75, -0.85, 0], [0.8, -1.35, 0]], 0.04)} /></Part>
    </group></group>
  );
}
