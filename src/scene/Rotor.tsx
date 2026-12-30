import * as THREE from "three";
import { TAU } from "../sim/machine";
import { useUI } from "../store";
import { ROTOR_BARS, makeWinding } from "../sim/winding";
import { Around, Spin } from "./bits";
import { BORE, GAP, L, ROTOR_SLOTS_WOUND, SHAFT_CORE } from "./dims";
import { box, endTurns, extrude, lathe, merge, polar, ring, rod, slotFill, slottedCircle, tube } from "./geo";
import { Geo, Mesh, Part, useGeo } from "./mats";
import { twist } from "./geo";

const circle = (r: number, n = 72): [number, number][] => Array.from({ length: n }, (_, i) => polar(r, (i / n) * TAU));

export function Shaft({ slipring }: { slipring: boolean }) {
  const end = slipring ? -4.0 : -2.55;
  return (
    <>
      <Part id="shaft">
        <Spin>
          <Geo n="shaft" deps={[slipring]} f={() => lathe([[0, end], [0.17, end], [0.18, end + 0.02], [0.18, -1.95], [0.225, -1.94], [0.225, -1.6], [0.27, -1.59], [0.27, -1.15], [SHAFT_CORE, -1.14], [SHAFT_CORE, 1.14], [0.27, 1.15], [0.27, 1.59], [0.225, 1.6], [0.225, 2.0], [0.21, 2.02], [0.21, 3.12], [0.185, 3.15], [0, 3.15]])} />
        </Spin>
      </Part>
      <Part id="key"><Spin><Geo n="steelDark" f={() => box([0.12, 0.13, 0.78], [0, 0.2, 2.6])} /></Spin></Part>
    </>
  );
}
/** Cage rotor: laminated core, skewed bars in slots, end rings with fan blades and balancing pins. */
export function CageRotor({ poles }: { poles: number }) {
  const n = ROTOR_BARS[poles], r = BORE[poles] - GAP, d = 0.2, skew = TAU / 36 / L;
  return (
    <Spin>
      <Part id="rotorCore">
        <Geo n="rotorIron" deps={[poles]} f={() => twist(extrude(slottedCircle(n, r, d, 0.16, 0.46, -1), -L / 2, L / 2, [circle(SHAFT_CORE + 0.001)], 14), skew)} />
      </Part>
      <Part id="rotorBars">
        <Geo n="aluminium" deps={[poles]} f={() => twist(merge(Array.from({ length: n }, (_, k) => [extrude(slotFill(k, n, r - d + 0.004, r - 0.049, 0.44), -L / 2 - 0.003, L / 2 + 0.003, [], 14), extrude(slotFill(k, n, r - 0.047, r - 0.003, 0.15), -L / 2 - 0.003, L / 2 + 0.003, [], 14)]).flat()), skew)} />
      </Part>
      <Part id="endRings">
        {[1, -1].map((e) => (
          <group key={e} rotation={[0, e > 0 ? 0 : Math.PI, 0]}>
            <Geo n="aluminium" deps={[poles]} f={() => lathe([[r - d - 0.06, L / 2 + 0.006], [r - 0.02, L / 2 + 0.006], [r - 0.04, L / 2 + 0.13], [r - d - 0.03, L / 2 + 0.15], [r - d - 0.06, L / 2 + 0.006]])} />
            <Around count={10} radius={r - d / 2 - 0.02} z={L / 2 + 0.22} n="aluminium" deps={[poles]} geo={() => new THREE.BoxGeometry(d * 0.85, 0.025, 0.18)} />
            <Around count={5} radius={r - d / 2 - 0.02} z={L / 2 + 0.18} n="steelDark" geo={() => rod(0.022, 0.12, [0, 0, 0])} angles={[0.31, 1.57, 2.83, 4.08, 5.34]} />
          </group>
        ))}
      </Part>
    </Spin>
  );
}
/** Wound rotor: insulated three-phase coils in slots, held by bands, led to three slip rings. */
export function WoundRotor({ poles }: { poles: number }) {
  const S = ROTOR_SLOTS_WOUND[poles], r = BORE[poles] - GAP, d = 0.2;
  const ends = useGeo(() => endTurns(makeWinding(S, poles), r - 0.065, r - d + 0.045, L / 2, 0.32, 0.036), [poles]);
  // The leads run inside the hollow shaft. That stretch is left out in sections, where it would show through the solid cut face.
  const cut = useUI((s) => s.section.on);
  return (
    <Spin>
      <Part id="rotorCore"><Geo n="rotorIron" deps={[poles]} f={() => extrude(slottedCircle(S, r, d, 0.18, 0.5, -1), -L / 2, L / 2, [circle(SHAFT_CORE + 0.001)])} /></Part>
      <Part id="rotorWinding">
        <Geo n="copper" deps={[poles]} f={() => merge(Array.from({ length: S }, (_, k) => [extrude(slotFill(k, S, r - d + 0.012, r - 0.108, 0.4), -L / 2, L / 2), extrude(slotFill(k, S, r - 0.1, r - 0.048, 0.4), -L / 2, L / 2)]).flat())} />
        <Geo n="liner" deps={[poles]} f={() => merge(Array.from({ length: S }, (_, k) => extrude(slotFill(k, S, r - 0.046, r - 0.036, 0.32), -L / 2 - 0.02, L / 2 + 0.02)))} />
        {ends.map((g, i) => <Mesh key={i} g={g} n="copper" />)}
        {[1, -1].map((e) => <Geo key={e} n="sensor" deps={[poles]} f={() => ring(r - 0.022, r - 0.008, 0.13, e * (L / 2 + 0.17))} />)}
      </Part>
      <Part id="rotorLeads">
        {(["phaseU", "phaseV", "phaseW"] as const).map((n, i) => {
          const a = (i * TAU) / 3 + 0.4, P = (q: number, z: number): [number, number, number] => [...polar(q, a), z];
          return <Geo key={n} n={n} deps={[poles, cut]} f={() => merge([tube([P(r - d + 0.04, -L / 2 - 0.26), P(0.42, -L / 2 - 0.34), P(0.3, -L / 2 - 0.42)], 0.028, 24), ...(cut ? [] : [tube([P(0.3, -L / 2 - 0.42), P(0.1, -1.6), P(0.09, -2.4), P(0.09, -3.1), P(0.13, -3.25 - i * 0.2), P(0.27, -3.38 - i * 0.2)], 0.028, 60)])])} />;
        })}
      </Part>
      <Part id="slipRings">
        <Geo n="resin" f={() => lathe([[0.181, -3.2], [0.25, -3.2], [0.25, -3.95], [0.181, -3.95], [0.181, -3.2]])} />
        {[0, 1, 2].map((i) => <Geo key={i} n="brass" f={() => ring(0.25, 0.36, 0.13, -3.36 - i * 0.2)} />)}
        {[0, 1].map((i) => <Geo key={i} n="resin" f={() => ring(0.25, 0.41, 0.025, -3.46 - i * 0.2)} />)}
      </Part>
    </Spin>
  );
}
