import * as THREE from "three";
import { useMemo } from "react";
import { STATOR_SLOTS, makeWinding } from "../sim/winding";
import { useUI } from "../store";
import { BORE, CORE_RO, GAP, L, SLOT_D } from "./dims";
import { V3, endTurns, extrude, merge, polar, ring, slotFill, slottedCircle, tube } from "./geo";
import { Geo, M, MatName, Mesh, Part, useGeo } from "./mats";

const circle = (r: number, n = 144): [number, number][] => Array.from({ length: n }, (_, i) => polar(r, (i / n) * Math.PI * 2));


export function Stator({ poles, form, side }: { poles: number; form: boolean; side: boolean }) {
  const S = STATOR_SLOTS[poles], r = BORE[poles], d = SLOT_D[poles], w = useMemo(() => makeWinding(S, poles), [S, poles]);
  const PH: MatName[] = useUI((s) => s.phases) ? ["phaseU", "phaseV", "phaseW"] : ["copper", "copper", "copper"];
  const heater = useUI((s) => s.options.heater), selected = useUI((s) => s.selected === "airGap" || s.view === "airgap");
  const a0 = r + 0.068, a1 = r + d - 0.012, mid = (a0 + a1) / 2, wide = 0.54, rf = (mid + a1) / 2, rn = (a0 + mid) / 2;
  const slots = useGeo(() => [0, 1, 2].map((ph) => merge(w.side.flatMap((s, k) => (s.phase === ph ? [slotFill(k, S, mid + 0.004, a1, wide - 0.08), slotFill(k, S, a0, mid - 0.004, wide - 0.08)].map((p) => extrude(p, -L / 2, L / 2)) : [])))), [w]);
  const lead = (i: number): V3[] => side ? [[...polar(a1, (i - 1) * 0.2), top - 0.1], [1.3, (i - 1) * 0.16, 1.3], [1.45, (i - 1) * 0.2, 0.95], [1.62, (i - 1) * 0.24, 0.62]] : [[...polar(a1, Math.PI / 2 - (i - 1) * 0.2), top - 0.1], [(i - 1) * 0.16, 1.14, 1.3], [(i - 1) * 0.2, 1.3, 0.95], [(i - 1) * 0.24, 1.62, 0.62]];
  const ends = useGeo(() => endTurns(w, rf, rn, L / 2, 0.36, d * (form ? 0.17 : 0.19), form), [w, form]);
  const top = L / 2 + 0.42;
  return (
    <>
      <Part id="statorCore"><Geo n="lamination" deps={[poles]} f={() => extrude(circle(CORE_RO), -L / 2, L / 2, [slottedCircle(S, r, d, 0.2, wide, 1)])} /></Part>
      <Part id="statorSlots">
        <Geo n="liner" deps={[poles]} f={() => merge(Array.from({ length: S }, (_, k) => {
          const o = slotFill(k, S, a0 - 0.01, r + d - 0.003, wide - 0.015), i = slotFill(k, S, a0 - 0.003, a1 + 0.003, wide - 0.07);
          return extrude(o, -L / 2 - 0.05, L / 2 + 0.05, [i]);
        }))} />
      </Part>
      <Part id="slotWedges"><Geo n="resin" deps={[poles]} f={() => merge(Array.from({ length: S }, (_, k) => extrude(slotFill(k, S, r + 0.036, a0 - 0.013, 0.34), -L / 2 - 0.03, L / 2 + 0.03)))} /></Part>
      <Part id="windings">{slots.map((g, i) => <Mesh key={i} g={g} n={PH[i]} />)}</Part>
      <Part id="endTurns">
        {ends.map((g, i) => <Mesh key={i} g={g} n={PH[i]} />)}
        {[1, -1].map((e) => <Geo key={e} n="liner" deps={[poles]} f={() => new THREE.TorusGeometry(a1 + 0.02, 0.012, 6, 90).translate(0, 0, e * (L / 2 + 0.24))} />)}
      </Part>
      <Part id="tempSensors">
        {[0, 1, 2].map((i) => {
          const a = Math.PI / 2 + (i - 1) * 0.55, P = (q: number, z: number): V3 => [...polar(q, a), z];
          return (
            <group key={i}>
              <mesh position={P(a1 + 0.035, top - 0.14)} castShadow><sphereGeometry args={[0.045, 16, 12]} /><M n="sensor" /></mesh>
              <Geo n="sensor" deps={[poles]} f={() => tube([P(a1 + 0.04, top - 0.14), P(a1 + 0.08, top - 0.02), [0.05 * (i - 1), 1.16, 1.28], [0.05 * (i - 1) - 0.42, 1.5, 0.85]], 0.012)} />
            </group>
          );
        })}
      </Part>
      {heater && (
        <Part id="heater">
          <Geo n="heater" deps={[poles]} f={() => ring(a1 + 0.035, a1 + 0.05, 0.1, -(L / 2 + 0.17))} />
          <Geo n="heater" deps={[poles]} f={() => tube([[0, a1 + 0.05, -(L / 2 + 0.17)], [0.1, 1.17, -1.25], [0.12, 1.2, -1.2]], 0.014)} />
        </Part>
      )}
      <Part id="airGap"><group visible={selected}><Geo n="gap" deps={[poles]} f={() => ring(r - GAP + 0.001, r - 0.001, L)} /></group></Part>
      {/* leads from the winding to the terminal box */}
      <Part id="terminals">
        {PH.map((n, i) => <Geo key={i} n={n} deps={[poles, side]} f={() => tube(lead(i), form ? 0.04 : 0.026)} />)}
      </Part>
    </>
  );
}
