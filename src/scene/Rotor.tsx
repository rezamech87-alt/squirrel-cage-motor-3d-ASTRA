import * as THREE from "three";
import { TAU } from "../sim/machine";
import type { CageKind } from "../sim/machine";
import { ROTOR_BARS } from "../sim/winding";
import { Around, Spin } from "./bits";
import { BORE, GAP, L, SHAFT_CORE } from "./dims";
import { box, extrude, lathe, merge, polar, rod, slotFill, slottedCircle } from "./geo";
import { Geo, Part } from "./mats";
import { twist } from "./geo";

const circle = (r: number, n = 72): [number, number][] => Array.from({ length: n }, (_, i) => polar(r, (i / n) * TAU));

export function Shaft({ end }: { end: number }) {
  return (
    <>
      <Part id="shaft">
        <Spin>
          <Geo n="shaft" deps={[end]} f={() => lathe([[0, end], [0.17, end], [0.18, end + 0.02], [0.18, -1.95], [0.225, -1.94], [0.225, -1.6], [0.27, -1.59], [0.27, -1.15], [SHAFT_CORE, -1.14], [SHAFT_CORE, 1.14], [0.27, 1.15], [0.27, 1.59], [0.225, 1.6], [0.225, 2.0], [0.21, 2.02], [0.21, 3.12], [0.185, 3.15], [0, 3.15]])} />
        </Spin>
      </Part>
      <Part id="key"><Spin><Geo n="steelDark" f={() => box([0.12, 0.08, 0.9], [0, 0.2, 2.57])} /></Spin></Part>
    </>
  );
}
/** Bar shape per cage: slot depth, slot width, bar pieces as [from, to] below the surface and width. */
export const BARS: Record<CageKind, { d: number; w: number; bars: [number, number, number][]; mat: "aluminium" | "copper" }> = {
  aluminium: { d: 0.2, w: 0.46, bars: [[0.049, 0.196, 0.44], [0.003, 0.047, 0.15]], mat: "aluminium" },
  copper: { d: 0.2, w: 0.42, bars: [[0.049, 0.196, 0.4]], mat: "copper" },
  deepbar: { d: 0.3, w: 0.26, bars: [[0.049, 0.296, 0.235]], mat: "copper" },
  double: { d: 0.31, w: 0.42, bars: [[0.049, 0.11, 0.4], [0.19, 0.306, 0.4]], mat: "copper" },
};
/** Cage rotor: laminated core, bars in slots, end rings. Cast cages carry fan blades and balancing pins. */
export function CageRotor({ poles, cage, skewed, x }: { poles: number; cage: CageKind; skewed: boolean; x: number }) {
  const n = ROTOR_BARS[poles], r = BORE[poles] - GAP, B = BARS[cage], d = B.d, cast = cage === "aluminium", skew = skewed ? TAU / 36 / L : 0, D = [poles, cage, skewed], out = cast ? 0.003 : 0.1;
  return (
    <Spin>
      <Part id="rotorCore" position={[0, 0, x * 0.1]}><Geo n="rotorIron" deps={D} f={() => twist(extrude(slottedCircle(n, r, d, 0.16, B.w, -1), -L / 2, L / 2, [circle(SHAFT_CORE + 0.001)], 14), skew)} /></Part>
      <Part id="rotorBars" position={[0, 0, x * 3.1]}><Geo n={B.mat} deps={D} f={() => twist(merge(Array.from({ length: n }, (_, k) => B.bars.map(([a, b, w]) => extrude(slotFill(k, n, r - b, r - a, w), -L / 2 - out, L / 2 + out, [], 14))).flat()), skew)} /></Part>
      <Part id="endRings">
        {[1, -1].map((e) => (
          <group key={e} position={[0, 0, x * (e > 0 ? 4 : 3.1 + 2.4)]} rotation={[0, e > 0 ? 0 : Math.PI, 0]}>
            {cast ? <>
              <Geo n="aluminium" deps={D} f={() => lathe([[r - d - 0.06, L / 2 + 0.006], [r - 0.02, L / 2 + 0.006], [r - 0.04, L / 2 + 0.13], [r - d - 0.03, L / 2 + 0.15], [r - d - 0.06, L / 2 + 0.006]])} />
              <Around count={10} radius={r - d / 2 - 0.02} z={L / 2 + 0.22} n="aluminium" deps={D} geo={() => new THREE.BoxGeometry(d * 0.85, 0.025, 0.18)} />
              <Around count={5} radius={r - d / 2 - 0.02} z={L / 2 + 0.18} n="steelDark" geo={() => rod(0.022, 0.12, [0, 0, 0])} angles={PINS} />
            </> : B.bars.map(([a, b], i) => <Geo key={i} n={i === 0 && cage === "double" ? "brass" : "copper"} deps={D} f={() => lathe([[r - b - 0.01, L / 2 + 0.105], [r - a + 0.01, L / 2 + 0.105], [r - a + 0.01, L / 2 + 0.2], [r - b - 0.01, L / 2 + 0.2], [r - b - 0.01, L / 2 + 0.105]])} />)}
          </group>
        ))}
      </Part>
    </Spin>
  );
}
const PINS = [0.31, 1.57, 2.83, 4.08, 5.34];
