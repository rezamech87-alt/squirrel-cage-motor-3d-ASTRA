import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { num, rpm, t } from "../../i18n";
import { curve, keyPoints, omega, supplyAt } from "../../sim/machine";
import { configure, engine, run, useUI } from "../../store";
import { Check, Formula, KV } from "../kit";
import { LoadControls, PolePicker, RotorResistance, StartStop, StatusBox } from "../MotorPanels";
import { useState } from "react";

const TQ = "#d9691a", CUR = "#2f6fe0", LOAD = "#51606a", FAM = ["#b9c4c8", "#94a3aa", "#6d7f88"];
export function Characteristics() {
  const adv = useUI((s) => s.level === "advanced"), lang = useUI((s) => s.lang), rev = useUI((s) => s.revision); useUI((s) => s.tick >> 1);
  const [gen, setGen] = useState(false), e = engine, m = e.machine, c = e.cfg, slip = c.type === "slipring", family = slip && adv, wide = adv && (gen || c.load === "overhauling");
  const rx = slip && !c.autoR ? e.rExt : slip ? c.rExt * m.r2Run : 0;
  const sup = supplyAt(c.f, c.voltage), ns = e.ns;
  const { data, k } = useMemo(() => {
    const to = wide ? 1.6 : 1, base = curve(m, sup, 0, 0, to, 170), ext = slip && rx > 0 ? curve(m, sup, rx, 0, to, 170) : null;
    const fam = family ? [2, 5, 10].map((r) => curve(m, sup, r * m.r2Run, 0, to, 170)) : [];
    return { k: keyPoints(m, sup, 0), data: base.map((o, i) => ({ n: o.n, T: o.t / m.tn, I: o.i1 / m.rated.i1, L: e.loadTorque(o.n) / m.tn, X: ext ? ext[i].t / m.tn : undefined, F0: fam[0]?.[i].t! / m.tn, F1: fam[1]?.[i].t! / m.tn, F2: fam[2]?.[i].t! / m.tn })) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev, wide, family, lang]);
  const pts: [string, string, typeof k.locked][] = [
    [t("Locked rotor (starting torque)", "Blockierter Rotor (Anlaufmoment)"), t("standstill, full voltage", "Stillstand, volle Spannung"), k.locked],
    ...(slip ? [] : [[t("Pull-up torque", "Sattelmoment"), t("smallest torque while speeding up", "kleinstes Moment beim Hochlauf"), k.pullUp] as [string, string, typeof k.locked]]),
    [t("Breakdown torque", "Kippmoment"), t("largest torque the motor can give", "größtes Moment des Motors"), k.breakdown],
    [t("Rated point (50 Hz, 400 V)", "Bemessungspunkt (50 Hz, 400 V)"), t("continuous operation", "Dauerbetrieb"), m.rated],
    [t("No load", "Leerlauf"), t("only friction and fan", "nur Reibung und Lüfter"), k.noLoad],
  ];
  const experiment = (f: () => void) => () => { f(); };
  return (
    <>
      <h1>{t("Torque, current and speed", "Drehmoment, Strom und Drehzahl")}</h1>
      <p>{t("The curve shows what the motor can give at each speed. It runs where the torque curve meets the load curve.", "Die Kurve zeigt, was der Motor bei jeder Drehzahl leisten kann. Er läuft dort, wo sich Drehmoment- und Lastkurve treffen.")}</p>
      <div className="well">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} margin={{ top: 12, right: 6, bottom: 16, left: -12 }}>
            <CartesianGrid stroke="#d9dedd" />
            <XAxis dataKey="n" type="number" domain={[0, "dataMax"]} tickFormatter={(v) => num(v)} tick={{ fontSize: 13 }} label={{ value: t("Speed in rpm", "Drehzahl in 1/min"), position: "insideBottom", offset: -8, fontSize: 13 }} />
            <YAxis ticks={wide ? [-4, -2, 0, 2, 4, 6, 8] : undefined} domain={wide ? [-5, 8] : [0, (x: number) => Math.ceil(x)]} allowDataOverflow tick={{ fontSize: 13 }} tickFormatter={(v) => num(v)} />
            <Tooltip isAnimationActive={false} content={({ active, payload }) => active && payload?.length ? <div className="tip">{num(payload[0].payload.n)} {rpm()}<br />{t("Torque", "Drehmoment")} {num(payload[0].payload.T, 2)} ×<br />{t("Current", "Strom")} {num(payload[0].payload.I, 2)} ×</div> : null} />
            {wide && <ReferenceLine y={0} stroke="#51606a" />}{wide && <ReferenceLine x={ns} stroke="#51606a" strokeDasharray="4 4" />}
            {family && ["F0", "F1", "F2"].map((f, i) => <Line key={f} dataKey={f} stroke={FAM[i]} dot={false} strokeWidth={1.8} isAnimationActive={false} />)}
            <Line dataKey="I" stroke={CUR} dot={false} strokeWidth={2} isAnimationActive={false} />
            <Line dataKey="L" stroke={LOAD} strokeDasharray="6 4" dot={false} strokeWidth={2} isAnimationActive={false} />
            <Line dataKey="T" stroke={TQ} dot={false} strokeWidth={2.8} isAnimationActive={false} />
            {rx > 0 && <Line dataKey="X" stroke="#a03fa0" dot={false} strokeWidth={2.4} isAnimationActive={false} />}
            {e.on && <ReferenceDot x={Math.min(e.n, ns * (wide ? 1.6 : 1))} y={e.op.t / m.tn} r={7} fill={TQ} stroke="#fff" strokeWidth={2} />}
            {e.on && <ReferenceDot x={Math.min(e.n, ns * (wide ? 1.6 : 1))} y={e.op.i1 / m.rated.i1} r={6} fill={CUR} stroke="#fff" strokeWidth={2} />}
          </LineChart>
        </ResponsiveContainer>
        <p className="legend"><span><i style={{ background: TQ }} />{t("Torque", "Drehmoment")}</span><span><i style={{ background: CUR }} />{t("Current", "Strom")}</span><span><i style={{ background: LOAD }} />{t("Load", "Last")}</span>{rx > 0 && <span><i style={{ background: "#a03fa0" }} />{t("Torque with external resistance", "Drehmoment mit externem Widerstand")}</span>}{family && <span><i style={{ background: FAM[1] }} />{t("2, 5 and 10 × R2", "2, 5 und 10 × R2")}</span>}<span>{t("Scale: multiples of the rated value", "Skala: Vielfaches des Bemessungswerts")}</span></p>
      </div>
      <StartStop /><StatusBox />
      <div className="stack"><h2>{t("Try it", "Ausprobieren")}</h2><div className="row">
        <button type="button" className="btn" onClick={experiment(() => run((x) => { x.hold(false); x.stop(); x.n = 0; x.configure({ load: "fan", level: 0.9, inertia: 30 }); x.start(); }))}>{t("Start a heavy fan", "Schweren Lüfter starten")}</button>
        <button type="button" className="btn" onClick={experiment(() => run((x) => { x.hold(false); x.configure({ load: "constant", level: 0 }); if (!x.on) x.start(); }))}>{t("No load", "Leerlauf")}</button>
        <button type="button" className="btn" onClick={experiment(() => run((x) => { x.hold(false); x.configure({ load: "constant", level: 1.5 }); if (!x.on) x.start(); }))}>{t("Overload 150 %", "Überlast 150 %")}</button>
        <button type="button" className="btn" onClick={experiment(() => run((x) => { x.hold(false); x.configure({ load: "constant", level: 3.8 }); if (!x.on) x.start(); }))}>{t("Stall it", "Kippen lassen")}</button>
        {adv && <button type="button" className="btn" onClick={experiment(() => run((x) => { x.hold(false); x.configure({ load: "overhauling", level: 0.8 }); if (!x.on) x.start(); }))}>{t("Generate", "Generatorbetrieb")}</button>}
      </div></div>
      <LoadControls /><RotorResistance /><PolePicker />
      {adv && <Check label={t("Show the range above synchronous speed", "Bereich über der Synchrondrehzahl zeigen")} on={wide} onChange={setGen} />}
      <section className="stack sec"><h2>{t("Important points on the curve", "Wichtige Punkte der Kurve")}</h2>
        <table className="dense"><thead><tr><th>{t("Point", "Punkt")}</th><th className="n">{rpm()}</th><th className="n">N·m</th><th className="n">A</th></tr></thead>
          <tbody>{pts.map(([a, b, o]) => <tr key={a}><td><strong>{a}</strong><br /><span className="note">{b}</span></td><td className="n">{num(o.n)}</td><td className="n">{num(o.t)}</td><td className="n">{num(o.i1, 1)}</td></tr>)}</tbody></table>
        {!slip && <p className="note">{t("The dip near the start comes from a side wave of the field (7th harmonic). Its size is illustrative.", "Die Delle kurz nach dem Anlauf entsteht durch eine Oberwelle des Feldes (7. Harmonische). Ihre Größe ist beispielhaft.")}</p>}
      </section>
      <section className="stack sec"><h2>{t("Slip", "Schlupf")}</h2>
        <Formula>s = (n<sub>s</sub> − n) / n<sub>s</sub> = ({num(ns)} − {num(e.n)}) / {num(ns)} = {num(((ns - e.n) / ns) * 100, 1)} %</Formula>
        <Formula>f<sub>2</sub> = |s| · f = {num((Math.abs(ns - e.n) / ns) * c.f, 1)} Hz</Formula>
        {adv && <KV rows={[[t("Power across the air gap", "Luftspaltleistung"), num(e.op.pag / 1000, 2) + " kW"], [t("Rotor heat (slip × air-gap power)", "Rotorwärme (Schlupf × Luftspaltleistung)"), num((e.op.pcu2 + e.op.pext) / 1000, 2) + " kW"], [t("Mechanical power", "Mechanische Leistung"), num((e.op.t * omega(e.n)) / 1000, 2) + " kW"], [t("Generating breakdown torque", "Kippmoment als Generator"), num(k.genBreakdown.t) + " N·m"]]} />}
      </section>
      <SlipRingLesson />
    </>
  );
}
function SlipRingLesson() {
  const slip = engine.cfg.type === "slipring";
  const rows: [string, string, string, string][] = [
    [t("Starting torque", "Anlaufmoment"), t("fixed by the cage design", "durch den Käfig festgelegt"), t("adjustable up to breakdown torque", "bis zum Kippmoment einstellbar"), t("up to the converter's current limit", "bis zur Stromgrenze des Umrichters")],
    [t("Starting current", "Anlaufstrom"), t("high, here about 6 × rated", "hoch, hier etwa 6 × Bemessungsstrom"), t("much lower with resistance", "mit Widerstand deutlich niedriger"), t("low, usually near rated current", "niedrig, meist nahe Bemessungsstrom")],
    [t("Heat while starting", "Wärme beim Anlauf"), t("inside the rotor", "im Rotor"), t("mostly in the external resistor", "größtenteils im externen Widerstand"), t("small", "gering")],
    [t("Speed control", "Drehzahlregelung"), t("none at a fixed supply", "am festen Netz keine"), t("possible, but wastes energy", "möglich, aber verlustreich"), t("wide range, efficient", "weiter Bereich, effizient")],
    [t("Maintenance", "Wartung"), t("bearings", "Lager"), t("bearings, brushes, rings, dust", "Lager, Bürsten, Ringe, Staub"), t("bearings, converter fans and capacitors", "Lager, Umrichterlüfter und Kondensatoren")],
    [t("Typical use", "Typischer Einsatz"), t("pumps, fans, most drives", "Pumpen, Lüfter, die meisten Antriebe"), t("mills, crushers, cranes, weak grids", "Mühlen, Brecher, Krane, schwache Netze"), t("anything that needs variable speed", "alles mit veränderlicher Drehzahl")],
  ];
  return (
    <section className="stack sec"><h2>{t("Cage, slip-ring or converter?", "Käfigläufer, Schleifringläufer oder Umrichter?")}</h2>
      <p>{t("More resistance in the rotor moves the peak of the torque curve towards standstill. The peak itself keeps its height. That gives strong torque from the first turn with less current, but every bit of resistance left in later costs speed and energy.", "Mehr Widerstand im Rotor verschiebt den Gipfel der Drehmomentkurve zum Stillstand hin. Seine Höhe bleibt gleich. So entsteht ab der ersten Umdrehung ein starkes Moment bei weniger Strom. Jeder Widerstand, der später eingeschaltet bleibt, kostet aber Drehzahl und Energie.")}</p>
      {!slip && <button type="button" className="btn primary" onClick={() => configure({ type: "slipring", rExt: 5 })}>{t("Switch to the slip-ring motor", "Zum Schleifringläufer wechseln")}</button>}
      <div style={{ overflowX: "auto" }}><table className="dense" style={{ minWidth: 560 }}><thead><tr><th /><th>{t("Cage, direct start", "Käfigläufer, Direktstart")}</th><th>{t("Slip-ring motor", "Schleifringläufer")}</th><th>{t("Cage with converter", "Käfigläufer mit Umrichter")}</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody></table></div>
      <p className="note">{t("Converters are a topic of stage two of this academy.", "Umrichter sind Thema der zweiten Ausbaustufe dieser Academy.")}</p>
    </section>
  );
}
