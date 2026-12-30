import { useUI } from "../store";
import { COMPONENTS } from "../data/components";
import { tx } from "../i18n";
import { Flow, Tag, airSpeed, useCfg } from "./bits";
import { EXPLODE as X } from "./dims";
import { FieldOverlay } from "./FieldOverlay";
import { Ends, Housing, Rails, SlipRingGear, TerminalBox } from "./Frame";
import { V3, polar } from "./geo";
import { COLORS, Cut } from "./mats";
import { CageRotor, Shaft, WoundRotor } from "./Rotor";
import { Stator } from "./Stator";

const AIR = [20, 42, 135, 158, 180, 202, 262, 278, 338, 360].map((g) => (g * Math.PI) / 180);
function Air() {
  return <>{AIR.map((a, i) => {
    const p = (r: number, z: number): V3 => [...polar(r, a), z];
    return <Flow key={i} color={COLORS.air} r={0.022} speed={airSpeed} pts={[p(0.95 + (i % 3) * 0.2, -4.1), p(0.7, -3.1), p(0.6, -2.7), p(0.9, -2.25), p(1.35, -2.1), p(1.49, -1.75), p(1.51, -1), p(1.51, 0.4), p(1.53, 1.5), p(1.62, 2.3), p(1.8, 3)]} />;
  })}</>;
}
/** Leader labels for the parts that matter in the current view. */
function Labels({ slipring, e }: { slipring: boolean; e: number }) {
  useUI((s) => s.lang);
  const only = useUI((s) => s.only), hidden = useUI((s) => s.hidden);
  return <>{Object.entries(COMPONENTS).filter(([id, c]) => c.at && (!c.only || (c.only === "slipring") === slipring) && !hidden.includes(id) && (!only || only.includes(id))).map(([id, c]) => {
    const [x, y, z] = c.at!; return <Tag key={id} p={[x, y + (c.shift === "box" ? e * X.box : 0), z + (c.shift && c.shift !== "box" ? e * X[c.shift] : 0)]} text={tx(c.name)} />;
  })}</>;
}
export function Motor() {
  const { type, poles } = useCfg(), e = useUI((s) => s.explode), air = useUI((s) => s.air), field = useUI((s) => s.field), labels = useUI((s) => s.labels), only = useUI((s) => s.only);
  const slipring = type === "slipring";
  return (
    <group>
      <Cut kind="static">
        <Housing />
        <TerminalBox e={e} />
        <Ends e={e} slipring={slipring} />
        <group position={[0, 0, e * X.stator]}><Stator poles={poles} /></group>
        {slipring && <SlipRingGear e={e} />}
        <group visible={!only}><Rails /></group>
      </Cut>
      <Cut kind="rotor">
        <group position={[0, 0, e * X.rotor]}>
          <Shaft slipring={slipring} />
          {slipring ? <WoundRotor poles={poles} /> : <CageRotor poles={poles} />}
        </group>
      </Cut>
      {air && <Air />}
      {field && <FieldOverlay key={poles + type} poles={poles} slipring={slipring} />}
      {labels && <Labels slipring={slipring} e={e} />}
    </group>
  );
}
