import { useUI } from "../store";
import { VARIANTS } from "../data/variants";
import { tx } from "../i18n";
import { engine, parts } from "../store";
import { Flow, Tag, airSpeed, useCfg } from "./bits";
import { EXPLODE as X } from "./dims";
import { Bench } from "./Bench";
import { FieldOverlay } from "./FieldOverlay";
import { Ends, Housing, Rails, TerminalBox } from "./Frame";
import { V3, polar } from "./geo";
import { COLORS, Cut } from "./mats";
import { BoxFrame, CoolantFlow, Cooler, SleeveBearing } from "./Modular";
import { CageRotor, Shaft } from "./Rotor";
import { Stator } from "./Stator";

const AIR = [20, 42, 135, 158, 180, 202, 262, 278, 338, 360].map((g) => (g * Math.PI) / 180);
function Air() {
  return <>{AIR.map((a, i) => {
    const p = (r: number, z: number): V3 => [...polar(r, a), z];
    return <Flow key={i} color={COLORS.air} r={0.022} speed={airSpeed} pts={[p(0.95 + (i % 3) * 0.2, -4.1), p(0.7, -3.1), p(0.6, -2.7), p(0.9, -2.25), p(1.35, -2.1), p(1.49, -1.75), p(1.51, -1), p(1.51, 0.4), p(1.53, 1.5), p(1.62, 2.3), p(1.8, 3)]} />;
  })}</>;
}
/** Leader labels for the parts that exist in the current motor. */
function Labels({ e }: { e: number }) {
  useUI((s) => s.lang); const only = useUI((s) => s.only), hidden = useUI((s) => s.hidden), here = parts(useUI());
  return <>{here.filter(([id, c]) => c.at && !hidden.includes(id) && (!only || only.includes(id))).map(([id, c]) => {
    const [x, y, z] = c.at!; return <Tag key={id} p={[x, y + (c.shift === "box" ? e * X.box : 0), z + (c.shift && c.shift !== "box" && c.shift !== "cooler" ? e * X[c.shift] : 0)]} text={tx(c.name)} />;
  })}</>;
}
const torqueSpeed = () => (engine.op.t / engine.machine.tn) * 0.9;
/** Orange helices: torque from the rotor surface along the shaft to the key. */
function TorqueFlow() {
  return <>{[0, 1, 2, 3].map((k) => <Flow key={k} color={COLORS.torque} r={0.035} spacing={0.9} speed={torqueSpeed} pts={Array.from({ length: 26 }, (_, i) => { const u = i / 25, z = -0.95 + u * 4.1, r = z < 0.95 ? 0.86 : z < 1.25 ? 0.86 - ((z - 0.95) / 0.3) * 0.5 : 0.31; return [...polar(r, -u * 9 + (k * Math.PI) / 2), z] as V3; })} />)}</>;
}
export function Motor() {
  const { poles, cage, cooling } = useCfg(), e = useUI((s) => s.explode), air = useUI((s) => s.air), field = useUI((s) => s.field), labels = useUI((s) => s.labels), only = useUI((s) => s.only), view = useUI((s) => s.view), variant = useUI((s) => s.variant), mount = useUI((s) => s.mount), skewed = useUI((s) => s.options.skew), px = useUI((s) => s.parts);
  const V = VARIANTS[variant], box = V.body !== "ribbed", fan = cooling === "IC411" || cooling === "IC416" || cooling === "IC611", flange = mount !== "B3", feet = mount === "B3" || mount === "B35", vertical = mount === "V1" && !only && view !== "field" && view !== "bench";
  return (
    <group rotation={[vertical ? Math.PI / 2 : 0, 0, 0]} position={[0, vertical ? 1.2 : 0, 0]}>
      <Cut kind="static">
        {box ? <BoxFrame open={V.body === "open"} e={e} /> : <Housing feet={feet} ex={!!V.ex} />}
        {V.body === "modular" && <Cooler water={cooling === "IC81W"} e={e} />}
        <group rotation={[0, 0, box ? -Math.PI / 2 : 0]}><TerminalBox e={e} mv={V.mv} cables={!box && !vertical} /></group>
        <Ends e={e} flange={flange} fan={fan} separate={cooling === "IC416"} sleeve={V.sleeve} box={box} />
        {V.sleeve && <><SleeveBearing z={1.78} id="bearingDE" e={e} /><SleeveBearing z={-1.78} id="bearingNDE" e={e} /></>}
        <group position={[0, 0, e * X.stator]}><Stator poles={poles} form={V.mv} side={box} /></group>
        <group visible={!only && feet}><Rails /></group>
      </Cut>
      <Cut kind="rotor"><group position={[0, 0, e * X.rotor]}><group position={[0, 0, px * -4]}><Shaft end={fan ? -2.55 : -2.1} /></group><CageRotor poles={poles} cage={cage} skewed={skewed} x={px} /></group></Cut>
      {air && (V.body === "ribbed" ? <Air /> : <CoolantFlow kind={cooling as "IC611" | "IC81W" | "IC01"} />)}
      {view === "torque" && <TorqueFlow />}
      {view === "bench" && <Bench />}
      {field && <FieldOverlay key={poles} poles={poles} />}
      {labels && <Labels e={e} />}
    </group>
  );
}
