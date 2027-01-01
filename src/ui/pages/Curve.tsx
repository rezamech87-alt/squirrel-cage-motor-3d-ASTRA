import { useMemo, useState } from "react";
import { num, rpm, t, tx } from "../../i18n";
import { CageKind, FN, atLoad, curve, keyPoints, makeMachine } from "../../sim/machine";
import { engine, run, useUI } from "../../store";
import { Chart } from "../Chart";
import { Check, Formula, KV, Tabs } from "../kit";
import { CAGES, LoadControls, PolePicker, StartStop, StarterPicker, StatusBox, SupplyControls } from "../MotorPanels";

const TQ = "#d9691a", CUR = "#c98f00", LOAD = "#51606a", FAM = { aluminium: "#0b6a80", copper: "#bd7440", deepbar: "#7b5cc4", double: "#2b9a5b" };
type Tab = "speed" | "power" | "load" | "cage";
export function Curve() {
  const adv = useUI((s) => s.level === "advanced"), rev = useUI((s) => s.revision); useUI((s) => s.tick >> 1);
  const [gen, setGen] = useState(false), [tab, setTab] = useState<Tab>("speed"), e = engine, m = e.machine, c = e.cfg, wide = gen || c.load === "overhauling";
  const sup = e.curveSupply, key = `${sup.u.toFixed(0)}|${sup.f.toFixed(1)}`, k = e.points(), ns = (120 * sup.f) / m.poles;
  const data = useMemo(() => curve(m, sup, 0, wide ? 1.4 : 1, 180).map((o) => ({ n: o.n, T: o.t / m.tn, I: o.i1 / m.rated.i1, L: e.loadTorque(o.n) / m.tn, Pin: o.pin / 1000, Pm: o.pshaft / 1000 })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, rev, wide]);
  const byLoad = useMemo(() => tab !== "load" ? [] : Array.from({ length: 30 }, (_, i) => { const x = 0.05 + i * 0.05, o = atLoad(m, x); return { x: x * 100, eta: (o.pshaft / o.pin) * 100, pf: o.pf * 100, I: (o.i1 / m.rated.i1) * 100 }; }), [m, tab]);
  const cages = useMemo(() => { if (tab !== "cage") return null; const K: CageKind[] = ["aluminium", "copper", "deepbar", "double"], ms = K.map((cage) => makeMachine({ ...m.spec, cage })), cs = ms.map((q) => curve(q, { u: q.un, f: FN }, 0, 1, 120)); return { rows: cs[0].map((o, i) => ({ n: o.n, ...Object.fromEntries(K.map((q, j) => [q, cs[j][i].t / ms[j].tn])) })), info: K.map((q, j) => ({ q, p: keyPoints(ms[j], { u: ms[j].un, f: FN }), m: ms[j] })) }; }, [m, tab]);
  const pts: [string, string, typeof k.locked][] = [
    [t("Locked rotor", "Blockierter Rotor"), t("standstill, this is the starting torque", "Stillstand, das ist das Anlaufmoment"), k.locked], [t("Pull-up torque", "Sattelmoment"), t("smallest torque while speeding up", "kleinstes Moment beim Hochlauf"), k.pullUp],
    [t("Breakdown torque", "Kippmoment"), t("largest torque the motor can give", "größtes Moment des Motors"), k.breakdown], [t("Rated point", "Bemessungspunkt"), t("continuous operation at 50 Hz", "Dauerbetrieb bei 50 Hz"), m.rated], [t("No load", "Leerlauf"), t("only friction and fan", "nur Reibung und Lüfter"), k.noLoad],
  ];
  const quick = (en: string, de: string, p: Parameters<typeof e.configure>[0], restart = false) => <button type="button" className="btn" onClick={() => run((x) => { x.hold(false); if (restart) { x.stop(); x.n = 0; } x.configure({ inertia: 1, ...p }); if (!x.on) x.start(); })}>{t(en, de)}</button>;
  return (
    <>
      <h1>{t("Torque, current and speed", "Drehmoment, Strom und Drehzahl")}</h1>
      <p>{t("The curve shows what the motor can give at each speed. It settles where the torque curve meets the load curve, in the green range.", "Die Kurve zeigt, was der Motor bei jeder Drehzahl leisten kann. Er läuft dort, wo sich Drehmoment- und Lastkurve treffen, im grünen Bereich.")}</p>
      <Tabs label={t("Diagram", "Diagramm")} value={tab} onChange={setTab} options={[["speed", t("Torque and current", "Moment und Strom")], ["power", t("Power", "Leistung")], ["load", t("Efficiency over load", "Wirkungsgrad über Last")], ["cage", t("Cage designs", "Käfigformen")]]} />
      {tab === "speed" && <Chart data={data} x="n" xLabel={t("Speed in rpm", "Drehzahl in 1/min")} yLabel={t("multiples of the rated value", "Vielfaches des Bemessungswerts")} yMin={wide ? -5 : 0} yMax={wide ? 8 : undefined} height={300} area={wide ? undefined : [k.breakdown.n * (ns / k.breakdown.ns), ns]} vlines={wide ? [{ x: ns, label: t("synchronous", "synchron") }] : []}
        curves={[{ key: "T", name: t("Torque", "Drehmoment"), color: TQ, width: 2.8, unit: "×" }, { key: "I", name: t("Current", "Strom"), color: CUR, unit: "×" }, { key: "L", name: t("Load", "Last"), color: LOAD, dash: "6 4", unit: "×" }]} dots={e.on ? [{ x: Math.min(e.n, ns * (wide ? 1.4 : 1)), y: e.op.t / m.tn, color: TQ }, { x: Math.min(e.n, ns * (wide ? 1.4 : 1)), y: e.op.i1 / m.rated.i1, color: CUR }] : []} />}
      {tab === "power" && <Chart data={data} x="n" xLabel={t("Speed in rpm", "Drehzahl in 1/min")} yLabel="kW" yMin={wide ? undefined : 0} height={300} curves={[{ key: "Pin", name: t("Electrical input", "Elektrische Aufnahme"), color: "#2b9a5b", unit: "kW", digits: 1 }, { key: "Pm", name: t("Shaft power", "Wellenleistung"), color: TQ, unit: "kW", digits: 1 }]} dots={e.on ? [{ x: Math.min(e.n, ns), y: e.op.pin / 1000, color: "#2b9a5b" }] : []} />}
      {tab === "load" && <><Chart data={byLoad} x="x" xLabel={t("Load in % of rated torque", "Last in % des Bemessungsmoments")} yLabel="%" yMax={160} height={300} curves={[{ key: "eta", name: t("Efficiency", "Wirkungsgrad"), color: "#2b9a5b", unit: "%", digits: 1 }, { key: "pf", name: t("Power factor × 100", "Leistungsfaktor × 100"), color: "#7b5cc4", unit: "", digits: 0 }, { key: "I", name: t("Current", "Strom"), color: CUR, unit: "%", digits: 0 }]} /><p className="note">{t("A lightly loaded motor still needs its magnetising current. That is why the current does not fall to zero and the power factor becomes poor.", "Auch ein schwach belasteter Motor braucht seinen Magnetisierungsstrom. Deshalb fällt der Strom nicht auf null und der Leistungsfaktor wird schlecht.")}</p></>}
      {tab === "cage" && cages && <><Chart data={cages.rows} x="n" xLabel={t("Speed in rpm", "Drehzahl in 1/min")} yLabel={t("torque, multiples of rated", "Moment, Vielfaches des Bemessungsmoments")} height={300} curves={cages.info.map(({ q }) => ({ key: q, name: tx(CAGES[q]), color: FAM[q], unit: "×" }))} />
        <table className="dense"><thead><tr><th>{t("Cage", "Käfig")}</th><th className="n">{t("Starting torque", "Anlaufmoment")}</th><th className="n">{t("Starting current", "Anlaufstrom")}</th><th className="n">{t("Rated slip", "Bemessungsschlupf")}</th><th className="n">{t("Efficiency", "Wirkungsgrad")}</th></tr></thead><tbody>{cages.info.map(({ q, p, m: x }) => <tr key={q}><td>{tx(CAGES[q])}</td><td className="n">{num(p.locked.t / x.tn, 2)} ×</td><td className="n">{num(p.locked.i1 / x.rated.i1, 1)} ×</td><td className="n">{num(x.rated.s * 100, 2)} %</td><td className="n">{num((x.rated.pshaft / x.rated.pin) * 100, 1)} %</td></tr>)}</tbody></table>
        <p>{t("At standstill the rotor frequency equals the supply frequency. The current is then pushed to the top of a deep bar, where less metal carries it. The bar acts like a higher resistance and gives more starting torque. Near rated speed the rotor frequency is only about 1 Hz and the whole bar conducts.", "Im Stillstand ist die Rotorfrequenz gleich der Netzfrequenz. Der Strom wird dann an die Oberkante eines hohen Stabs gedrängt, wo ihn weniger Metall führt. Der Stab wirkt wie ein höherer Widerstand und liefert mehr Anlaufmoment. Nahe der Bemessungsdrehzahl beträgt die Rotorfrequenz nur etwa 1 Hz und der ganze Stab leitet.")}</p>
        <p className="note">{t("Qualitative comparison with fictional parameters. Choose a cage under 3D motor, Configure to see its bars.", "Qualitativer Vergleich mit fiktiven Parametern. Unter 3D-Motor, Einrichten lässt sich ein Käfig wählen und ansehen.")}</p></>}
      <StartStop /><StatusBox />
      <div className="stack"><h2>{t("Try it", "Ausprobieren")}</h2><div className="row">
        {quick("Start a heavy fan", "Schweren Lüfter starten", { load: "fan", level: 0.9, inertia: 2 }, true)}{quick("No load", "Leerlauf", { load: "conveyor", level: 0 })}{quick("Overload 150 %", "Überlast 150 %", { load: "conveyor", level: 1.5 })}{quick("Stall it", "Kippen lassen", { load: "conveyor", level: 3.8 })}{quick("Generate", "Generatorbetrieb", { load: "overhauling", level: 0.8 })}
      </div></div>
      <StarterPicker /><SupplyControls /><LoadControls /><PolePicker />
      {adv && <Check label={t("Show the range above synchronous speed", "Bereich über der Synchrondrehzahl zeigen")} on={wide} onChange={setGen} />}
      <section className="stack sec"><h2>{t("Important points on the curve", "Wichtige Punkte der Kurve")}</h2>
        <table className="dense"><thead><tr><th>{t("Point", "Punkt")}</th><th className="n">{rpm()}</th><th className="n">N·m</th><th className="n">A</th></tr></thead><tbody>{pts.map(([a, b, o]) => <tr key={a}><td><strong>{a}</strong><br /><span className="note">{b}</span></td><td className="n">{num(o.n)}</td><td className="n">{num(o.t)}</td><td className="n">{num(o.i1, 1)}</td></tr>)}</tbody></table>
        <p className="note">{t("The dip near the start comes from a side wave of the field (7th harmonic). Its size is illustrative.", "Die Delle kurz nach dem Anlauf entsteht durch eine Oberwelle des Feldes (7. Harmonische). Ihre Größe ist beispielhaft.")}</p></section>
      <section className="stack sec"><h2>{t("Slip", "Schlupf")}</h2>
        {e.on ? <><Formula>s = (n<sub>s</sub> − n) / n<sub>s</sub> = ({num(e.ns)} − {num(e.n)}) / {num(e.ns)} = {num(e.op.s * 100, 1)} %</Formula><Formula>f<sub>2</sub> = |s| · f = {num(e.op.f2, 1)} Hz</Formula></> : <p className="note">{t("Start the motor to see its slip.", "Starten Sie den Motor, um den Schlupf zu sehen.")}</p>}
        {adv && <KV rows={[[t("Power across the air gap", "Luftspaltleistung"), num(e.op.pag / 1000, 2) + " kW"], [t("Rotor heat (slip × air-gap power)", "Rotorwärme (Schlupf × Luftspaltleistung)"), num(e.op.pcu2 / 1000, 2) + " kW"], [t("Converted to mechanical power", "In mechanische Leistung gewandelt"), num(e.op.pconv / 1000, 2) + " kW"], [t("Generating breakdown torque", "Kippmoment als Generator"), num(k.genBreakdown.t) + " N·m"]]} />}</section>
    </>
  );
}
