import { useDeferredValue, useMemo, useState } from "react";
import { num, t, tx } from "../../i18n";
import { RT3, keyPoints } from "../../sim/machine";
import { Starter, simulateStart, ydAllowed } from "../../sim/engine";
import { engine, run, useUI } from "../../store";
import { Chart } from "../Chart";
import { PageHead, Seg, Tabs } from "../kit";
import { LoadControls, STARTERS, StartStop, StatusBox } from "../MotorPanels";
import { go } from "../nav";

export const SCOL: Record<Starter, string> = { dol: "#c8281a", yd: "#d9691a", soft: "#7b5cc4", vfd: "#0b6a80" };
const ALL: Starter[] = ["dol", "yd", "soft", "vfd"];
type Box = [string, string, string, string]; // name en, de, task en, de
const CHAIN: Record<Starter, Box[]> = {
  dol: [["Supply", "Netz", "three phases", "drei Phasen"], ["Circuit protection", "Kurzschlussschutz", "breaks short circuits", "trennt Kurzschlüsse"], ["Contactor", "Schütz", "switches on and off", "schaltet ein und aus"], ["Overload protection", "Überlastschutz", "watches the current", "überwacht den Strom"], ["Motor", "Motor", "full voltage at once", "sofort volle Spannung"]],
  yd: [["Supply", "Netz", "three phases", "drei Phasen"], ["Circuit protection", "Kurzschlussschutz", "breaks short circuits", "trennt Kurzschlüsse"], ["Main contactor", "Netzschütz", "connects the supply", "verbindet das Netz"], ["Star contactor", "Sternschütz", "first stage", "erste Stufe"], ["Delta contactor", "Dreieckschütz", "second stage", "zweite Stufe"], ["Motor", "Motor", "six winding ends", "sechs Wicklungsenden"]],
  soft: [["Supply", "Netz", "three phases", "drei Phasen"], ["Circuit protection", "Kurzschlussschutz", "breaks short circuits", "trennt Kurzschlüsse"], ["Semiconductors", "Halbleiter", "cut the voltage, on a heat sink", "schneiden die Spannung an, auf Kühlkörper"], ["Control electronics", "Steuerelektronik", "raises the voltage", "erhöht die Spannung"], ["Bypass contactor", "Bypass-Schütz", "carries the running current", "führt den Betriebsstrom"], ["Motor", "Motor", "voltage rises smoothly", "Spannung steigt sanft"]],
  vfd: [["Supply", "Netz", "three phases", "drei Phasen"], ["Circuit protection", "Kurzschlussschutz", "breaks short circuits", "trennt Kurzschlüsse"], ["Rectifier", "Gleichrichter", "AC to DC", "AC zu DC"], ["DC link", "Zwischenkreis", "smooths and stores", "glättet und speichert"], ["Inverter", "Wechselrichter", "makes a new frequency", "erzeugt neue Frequenz"], ["Motor", "Motor", "voltage and frequency rise", "Spannung und Frequenz steigen"]],
};
const TEXT: Record<Starter, [string, string, string, string]> = {
  dol: ["Simple, robust and cheap. The motor gets full voltage and develops its full starting torque. Grid, couplings and gearbox feel the full jolt.", "Einfach, robust und günstig. Der Motor bekommt sofort volle Spannung und entwickelt sein volles Anlaufmoment. Netz, Kupplungen und Getriebe spüren den ganzen Stoß.", "The current at standstill depends on the design of the motor. There is no fixed multiplier; the locked-rotor current in the data sheet counts.", "Der Strom im Stillstand hängt von der Bauart des Motors ab. Es gibt keinen festen Faktor; es zählt der Anzugsstrom im Datenblatt."],
  yd: ["The winding starts in star and gets only 58 % of its voltage. Line current and torque fall to about one third. It then changes to delta.", "Die Wicklung startet im Stern und erhält nur 58 % ihrer Spannung. Netzstrom und Drehmoment sinken auf etwa ein Drittel. Danach wird auf Dreieck umgeschaltet.", "One third is an ideal value. The change-over briefly interrupts the current and can cause a second current peak, which this model does not calculate. The motor must be designed for delta at the line voltage. If the load needs more than a third of the starting torque, the motor hangs in star.", "Ein Drittel ist ein Idealwert. Beim Umschalten wird der Strom kurz unterbrochen; dabei kann eine zweite Stromspitze entstehen, die dieses Modell nicht berechnet. Der Motor muss für Dreieck bei der Netzspannung ausgelegt sein. Braucht die Last mehr als ein Drittel des Anlaufmoments, bleibt der Motor im Stern hängen."],
  soft: ["Semiconductors raise the voltage step by step. The start is smooth, but the frequency stays at grid frequency, so torque falls with the square of the voltage.", "Halbleiter erhöhen die Spannung allmählich. Der Anlauf ist sanft, aber die Frequenz bleibt gleich. Deshalb sinkt das Drehmoment mit dem Quadrat der Spannung.", "Good for pumps, fans and conveyors with light starting torque. A soft starter can also stop gently. It cannot run the motor continuously at a lower speed.", "Gut für Pumpen, Lüfter und Förderer mit leichtem Anlauf. Ein Softstarter kann auch sanft stoppen. Er kann den Motor nicht dauerhaft langsamer laufen lassen."],
  vfd: ["The converter raises frequency and voltage together. Slip stays small the whole time, so the motor gives full torque at about rated current.", "Der Umrichter erhöht Frequenz und Spannung gemeinsam. Der Schlupf bleibt die ganze Zeit klein, deshalb liefert der Motor volles Drehmoment bei etwa Bemessungsstrom.", "It costs more, needs cooling and screened cables, and loses a few percent of the energy. In return the speed can be adjusted, which often saves far more with pumps and fans.", "Er kostet mehr, braucht Kühlung und geschirmte Kabel und verliert einige Prozent der Energie. Dafür ist die Drehzahl einstellbar, was bei Pumpen und Lüftern oft weit mehr spart."],
};
export function EquipmentChain({ s }: { s: Starter }) {
  const b = CHAIN[s], w = 860 / b.length, on = engine.on && engine.cfg.starter === s, st = engine.stage;
  const active = (i: number) => on && !(s === "yd" && ((i === 3 && st !== "star") || (i === 4 && st !== "delta"))) && !(s === "soft" && ((i === 4 && st !== "bypass") || (i === 2 && st === "bypass")));
  return (
    <div className="well scroll"><svg className="pic" viewBox="0 0 860 128" style={{ minWidth: 700 }} role="img" aria-label={t("Equipment from supply to motor", "Geräte vom Netz bis zum Motor")}>
      <path d={`M${w / 2},46 H${860 - w / 2}`} stroke="#51606a" strokeWidth={3} />{on && <path className="flow" d={`M${w / 2},46 H${860 - w / 2}`} stroke="#e0a800" strokeWidth={4} fill="none" />}
      {b.map(([en, de, a, z], i) => <g key={en} opacity={on && !active(i) ? 0.45 : 1}><rect x={i * w + 8} y={16} width={w - 16} height={60} rx={3} fill={active(i) ? "#fff3cf" : "#fff"} stroke={active(i) ? "#c98f00" : "#81909a"} strokeWidth={2} /><text x={i * w + w / 2} y={51} textAnchor="middle" fontWeight={600}>{t(en, de)}</text><foreignObject x={i * w + 4} y={80} width={w - 8} height={48}><p className="note" style={{ fontSize: 12.5, textAlign: "center", lineHeight: 1.25 }}>{t(a, z)}</p></foreignObject></g>)}
    </svg></div>
  );
}
export function Starting() {
  useUI((s) => s.tick >> 1); const rev = useDeferredValue(useUI((s) => s.revision)), adv = useUI((s) => s.level === "advanced"), c = engine.cfg, m = engine.machine;
  const [sel, setSel] = useState<Starter>(c.starter), [what, setWhat] = useState<"i" | "T" | "n">("i");
  const sims = useMemo(() => ALL.filter((s) => s !== "yd" || ydAllowed(c)).map((s) => ({ s, r: simulateStart({ ...c, starter: s, f: s === "vfd" ? 50 : c.f }, 30, 0.02) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rev]);
  const end = Math.max(...sims.map(({ r }) => r.rows.at(-1)!.t)), rows = useMemo(() => Array.from({ length: 260 }, (_, i) => { const x = (end * i) / 259; return { t: x, ...Object.fromEntries(sims.flatMap(({ s, r }) => { const p = r.rows[Math.min(r.rows.length - 1, Math.round(x / 0.02))]; return [[s, what === "n" ? p.n : p[what]], ...(s === "dol" && what === "T" ? [["L", p.L]] : [])]; })) }; }), [sims, end, what]);
  const lock = keyPoints(m, { u: m.un, f: 50 }).locked;
  return (
    <>
      <PageHead title={t("Four ways to start the same motor", "Vier Wege, denselben Motor zu starten")}>{t("A cage rotor needs no connection from outside. Starting is therefore a question of how the stator is supplied. All four methods below start the same motor with the same load.", "Ein Käfigläufer braucht keinen Anschluss von außen. Beim Start geht es deshalb nur darum, wie der Stator versorgt wird. Alle vier Verfahren starten hier denselben Motor mit derselben Last.")}</PageHead>
      <Tabs label={t("Starting method", "Startverfahren")} value={sel} onChange={(s) => { setSel(s); }} options={ALL.map((s) => [s, tx(STARTERS[s])])} />
      <div className="stack" style={{ marginTop: 14 }}>
        <EquipmentChain s={sel} />
        <p>{t(TEXT[sel][0], TEXT[sel][1])}</p>{adv && <p className="note">{t(TEXT[sel][2], TEXT[sel][3])}</p>}
        {sel === "yd" && !ydAllowed(c) ? <p className="errbox">{t(`Not available for this ${num(m.un)} V motor. Star-delta is limited to low-voltage motors here.`, `Für diesen ${num(m.un)}-V-Motor nicht verfügbar. Stern-Dreieck ist hier auf Niederspannungsmotoren beschränkt.`)}</p>
          : <div className="row"><button type="button" className="btn primary" onClick={() => run((e) => { e.stop(); e.n = 0; e.hold(false); e.configure({ starter: sel, f: sel === "vfd" ? 50 : c.f }); e.start(); })}>{t("Start the motor this way", "Motor so starten")}</button><StartStop /></div>}
        <StatusBox />
        {sel === "vfd" && <button type="button" className="btn" onClick={() => go("vfd")}>{t("Look inside the converter", "In den Umrichter hineinsehen")}</button>}
      </div>
      <section className="stack sec" style={{ marginTop: 22 }}><h2>{t("Comparison", "Vergleich")}</h2>
        <div className="duo"><div className="stack"><LoadControls /><p className="note">{t("Motor", "Motor")}: {num(m.pn / 1000, m.pn % 1000 ? 1 : 0)} kW, {num(m.un)} V, {m.poles} {t("poles", "Pole")}. {t("Its locked-rotor current is", "Sein Anzugsstrom beträgt")} {num(lock.i1 / m.rated.i1, 1)} × {t("rated current", "Bemessungsstrom")}.</p></div>
          <div className="stack"><Seg label={t("Quantity", "Größe")} value={what} onChange={setWhat} options={[["i", t("Line current", "Netzstrom")], ["T", t("Motor torque", "Motormoment")], ["n", t("Speed", "Drehzahl")]]} />
            <Chart data={rows} x="t" xLabel={t("Time in s", "Zeit in s")} xDigits={end < 4 ? 1 : 0} yLabel={what === "n" ? "1/min" : t("multiples of the rated value", "Vielfaches des Bemessungswerts")} height={290} curves={[...sims.map(({ s }) => ({ key: s, name: tx(STARTERS[s]), color: SCOL[s] })), ...(what === "T" ? [{ key: "L", name: t("Load (direct start)", "Last (Direktstart)"), color: "#51606a", dash: "6 4" }] : [])]} /></div></div>
        <div className="scroll"><table className="dense" style={{ minWidth: 780 }}><thead><tr><th /><th className="n">{t("Peak line current", "Höchster Netzstrom")}</th><th className="n">{t("Peak demand", "Höchste Netzleistung")}</th><th className="n">{t("Torque at standstill", "Moment im Stillstand")}</th><th className="n">{t("Time to speed", "Hochlaufzeit")}</th><th className="n">{t("Rotor heat", "Rotorwärme")}</th><th className="n">{t("Energy to start", "Energie für den Start")}</th><th>{t("Speed control", "Drehzahl einstellbar")}</th></tr></thead>
          <tbody>{sims.map(({ s, r }) => <tr key={s}><th scope="row"><span style={{ color: SCOL[s] }}>■</span> {tx(STARTERS[s])}</th><td className="n">{num(r.iMax, 1)} × ({num(r.iMax * m.rated.i1)} A)</td><td className="n">{num((RT3 * m.un * r.iMax * m.rated.i1) / 1000)} kVA</td><td className="n">{num(r.tStart, 2)} ×</td><td className="n">{r.started ? num(r.tDone, 1) + " s" : t("does not reach speed", "läuft nicht hoch")}</td><td className="n">{num(r.rotorHeat / 1000, 1)} kJ</td><td className="n">{num(r.energy / 1000, 1)} kJ</td><td>{s === "vfd" ? t("yes, wide range", "ja, weiter Bereich") : t("no", "nein")}</td></tr>)}</tbody></table></div>
        <p className="note">{t("Averages over grid periods, without the short current peak in the first milliseconds. The torque of the converter at standstill rises with its frequency ramp. Losses inside starter and converter are not part of the energy.", "Mittelwerte über Netzperioden, ohne die kurze Stromspitze der ersten Millisekunden. Beim Umrichter wächst das Moment im Stillstand mit der Frequenzrampe. Verluste in Starter und Umrichter sind in der Energie nicht enthalten.")}</p>
        <p className="warnbox">{t("Block diagrams for understanding only. They contain no terminal connections and are no wiring or switching instruction.", "Blockschaltbilder nur zum Verstehen. Sie zeigen keine Klemmenbelegung und sind keine Anschluss- oder Schaltanweisung.")}</p></section>
    </>
  );
}
