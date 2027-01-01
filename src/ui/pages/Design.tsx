import { useMemo, useState } from "react";
import { REFERENCES } from "../../data/reference";
import { massOf } from "../../data/plate";
import { num, rpm, t } from "../../i18n";
import { DEFAULT_SPEC, atLoad, keyPoints, makeMachine } from "../../sim/machine";
import { electromagnetic, masses, mechanical } from "../../sim/design";
import { useUI } from "../../store";
import { Formula, KV, PageHead, Seg, Slider } from "../kit";

type Row = [string, string, string, string]; // quantity, model, data sheet, deviation
function Compare() {
  const [id, setId] = useState("15"), R = REFERENCES.find((r) => r.id === id)!;
  const rows = useMemo(() => {
    const m = makeMachine({ pn: R.pn, un: R.un, poles: 4, cage: "aluminium" }), o = m.rated, k = keyPoints(m, { u: R.un, f: 50 }), eta = (x: number) => { const a = atLoad(m, x); return (100 * a.pshaft) / a.pin; };
    const rel = (a: number, b: number) => num((a / b - 1) * 100, 1) + " %", out: Row[] = [];
    const add = (n: string, a: number, b: number | undefined, d: number, u = "", pts = false) => out.push([n, num(a, d) + u, b === undefined ? t("not printed", "nicht angegeben") : num(b, d) + u, b === undefined ? "–" : pts ? num(a - b, d) + t(" pts", " Pkt.") : rel(a, b)]);
    add(t("Rated speed", "Bemessungsdrehzahl"), o.n, R.n, 0, " " + rpm()); add(t("Rated current", "Bemessungsstrom"), o.i1, R.i, 1, " A"); add(t("Power factor", "Leistungsfaktor"), o.pf, R.pf, 2);
    add(t("Efficiency, full load", "Wirkungsgrad, Volllast"), (100 * R.pn) / o.pin, 100 * R.eta, 1, " %", true); add(t("Efficiency, 75 % load", "Wirkungsgrad, 75 % Last"), eta(0.75), 100 * R.eta75, 1, " %", true); add(t("Efficiency, half load", "Wirkungsgrad, halbe Last"), eta(0.5), 100 * R.eta50, 1, " %", true);
    add(t("Starting current", "Anzugsstrom"), k.locked.i1 / o.i1, R.ist, 1, " × In"); add(t("Starting torque", "Anzugsmoment"), k.locked.t / m.tn, R.tst, 2, " × Tn"); add(t("Breakdown torque", "Kippmoment"), k.breakdown.tShaft / m.tn, R.tb, 2, " × Tn");
    add(t("Rotor inertia", "Läuferträgheit"), m.j, R.j, m.j < 1 ? 3 : 1, " kg·m²"); add(t("Weight", "Gewicht"), massOf(R.frame), R.mass, 0, " kg"); return out;
  }, [R, useUI((s) => s.lang)]);
  return (
    <section className="stack"><h2>{t("Against real data sheets", "Vergleich mit echten Datenblättern")}</h2>
      <p>{t("The circuit was fitted to these four motors. Between them the values are interpolated.", "Die Schaltung wurde an diese vier Motoren angepasst. Dazwischen sind die Werte interpoliert.")}</p>
      <Seg label={t("Motor", "Motor")} value={id} onChange={setId} options={REFERENCES.map((r) => [r.id, num(r.pn / 1000, 0) + " kW"] as [string, string])} />
      <p className="note">{R.source}, {R.un < 1000 ? R.un + " V" : R.un / 1000 + " kV"}, {t("4 poles", "4 Pole")}. <a href={R.url} target="_blank" rel="noreferrer">{t("Data sheet", "Datenblatt")}</a></p>
      <div className="scroll"><table><thead><tr><th>{t("Value", "Größe")}</th><th>{t("Simulator", "Simulator")}</th><th>{t("Data sheet", "Datenblatt")}</th><th>{t("Difference", "Abweichung")}</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>)}</tr>)}</tbody></table></div>
    </section>
  );
}
function Drawn() {
  const M = useMemo(() => makeMachine(DEFAULT_SPEC), []), e = electromagnetic(M), w = masses(M), T = (v: number) => num(v, 2) + " T";
  const rows: [string, string, string, boolean][] = [
    [t("Air gap", "Luftspalt"), num(e.gap, 2) + " mm", t("about ", "etwa ") + num(e.gapRule, 2) + " mm", true],
    [t("Flux density in the air gap", "Flussdichte im Luftspalt"), T(e.bGap), "0,7–0,9 T", e.bGap > 0.7 && e.bGap < 0.9],
    [t("Flux density in the teeth", "Flussdichte in den Zähnen"), T(e.bTooth), t("below 1.8 T", "unter 1,8 T"), e.bTooth < 1.8],
    [t("Flux density in the yoke", "Flussdichte im Joch"), T(e.bYoke), "1,3–1,5 T", e.bYoke < 1.5],
    [t("Current density in the copper", "Stromdichte im Kupfer"), num(e.j, 1) + " A/mm²", t("4–7 A/mm² (assumed)", "4–7 A/mm² (angenommen)"), Math.round(e.j * 10) >= 40 && e.j < 7],
    [t("Current along the bore", "Strombelag an der Bohrung"), num(e.load / 1000, 0) + " kA/m", "30–65 kA/m", e.load > 30000],
    [t("Winding resistance, from the copper", "Wicklungswiderstand, aus dem Kupfer"), num(e.r1, 2) + " Ω", num(e.r1Model, 2) + t(" Ω in the circuit", " Ω in der Schaltung"), Math.abs(e.r1 / e.r1Model - 1) < 0.1],
    [t("No-load current, from the air gap", "Leerlaufstrom, aus dem Luftspalt"), num(e.im, 1) + " A", num(e.imModel, 1) + t(" A in the circuit", " A in der Schaltung"), Math.abs(e.im / e.imModel - 1) < 0.1],
    [t("Weight, from the drawn volumes", "Gewicht, aus den gezeichneten Volumen"), num(w.total) + " kg", t("145 kg published", "145 kg veröffentlicht"), Math.abs(w.total / 145 - 1) < 0.1],
    [t("Rotor inertia, from the drawn volumes", "Läuferträgheit, aus den gezeichneten Volumen"), num(w.j, 3) + " kg·m²", num(0.1138, 3) + t(" kg·m² published", " kg·m² veröffentlicht"), Math.abs(w.j / 0.1138 - 1) < 0.1],
  ];
  return (
    <section className="stack sec"><h2>{t("Can the drawn motor deliver 15 kW?", "Schafft der gezeichnete Motor 15 kW?")}</h2>
      <p>{t("These values follow from the dimensions of the 3D model alone. They are compared with usual ranges and with the circuit.", "Diese Werte folgen allein aus den Maßen des 3D-Modells. Verglichen werden sie mit üblichen Bereichen und mit der Schaltung.")}</p>
      <div className="scroll"><table><thead><tr><th>{t("Value", "Größe")}</th><th>{t("3D model", "3D-Modell")}</th><th>{t("For comparison", "Zum Vergleich")}</th><th>{t("Result", "Ergebnis")}</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{t(r[2].replace(/(\d),(\d)/g, "$1.$2"), r[2])}</td><td>{r[3] ? t("✓ agrees", "✓ passt") : t("~ deviates", "~ weicht ab")}</td></tr>)}</tbody></table></div>
      <p className="note">{t(`The drawn winding has ${e.N} turns per phase with ${num(e.copperMass, 0)} kg of copper, in ${e.slots[0]} stator slots facing ${e.slots[1]} rotor bars. Deviations stay visible on purpose: the yoke runs somewhat high and the current along the bore somewhat low.`, `Die gezeichnete Wicklung hat ${e.N} Windungen je Strang mit ${num(e.copperMass, 0)} kg Kupfer, in ${e.slots[0]} Ständernuten gegenüber ${e.slots[1]} Läuferstäben. Abweichungen bleiben bewusst sichtbar: Das Joch ist etwas hoch ausgenutzt, der Strombelag etwas niedrig.`)}</p>
    </section>
  );
}
function Shaft() {
  const M = useMemo(() => makeMachine(DEFAULT_SPEC), []), [F, setF] = useState(1500), k = mechanical(M, F), MPa = (v: number) => num(v / 1e6, 0) + " MPa", y = 62, x0 = 70, xB = 320, xF = 390, bend = Math.min(26, F / 250);
  return (
    <section className="stack sec"><h2>{t("Shaft and bearings", "Welle und Lager")}</h2><p>{t("A belt or a misaligned coupling pulls sideways at the shaft end. The bearing beside it feels more than that force.", "Ein Riemen oder eine schlecht ausgerichtete Kupplung zieht seitlich am Wellenende. Das Lager daneben spürt mehr als diese Kraft.")}</p>
      <div className="well"><svg className="pic" viewBox="0 0 520 150" role="img" aria-label={t("Forces on the shaft", "Kräfte an der Welle")}>
        <path d={`M40,${y} H${xB} Q${(xB + xF) / 2},${y + bend * 0.2} ${xF + 30},${y + bend}`} stroke="#81909a" strokeWidth={14} fill="none" /><rect x={130} y={y - 30} width={140} height={60} fill="#9db0b9" stroke="#51606a" />
        {[x0, xB].map((x) => <path key={x} d={`M${x},${y + 9} l-12,20 h24 z`} fill="#c6cdd1" stroke="#51606a" />)}
        {F > 0 && <path d={`M${xF},${y - 46} v${22 + bend * 0.5}`} stroke="#d9691a" strokeWidth={5} />}{F > 0 && <path d={`M${xF - 8},${y - 24 + bend * 0.5} l8,14 8,-14 z`} fill="#d9691a" />}
        <text x={xF + 12} y={y - 32}>{num(F)} N</text><text x={x0 - 22} y={y + 48}>{num(k.RB)} N</text><text x={xB - 22} y={y + 48}>{num(k.RA)} N</text><text x={x0 - 22} y={y + 68}>{t("non-drive end", "B-Seite")}</text><text x={xB - 22} y={y + 68}>{t("drive end", "A-Seite")}</text>
      </svg></div>
      <Slider label={t("Sideways pull at the shaft end", "Seitliche Kraft am Wellenende")} unit="N" value={F} min={0} max={6000} step={100} onChange={setF} />
      <KV rows={[
        [t("Calculated bearing life L10h", "Rechnerische Lagerlebensdauer L10h"), k.life > 2e5 ? t("over 200,000 h", "über 200.000 h") : num(k.life) + " h"], [t("Pull that still allows 20,000 h", "Kraft, die noch 20.000 h erlaubt"), num(Math.round(k.allowed / 100) * 100) + " N"],
        [t("Bending stress at the shaft shoulder", "Biegespannung am Wellenabsatz"), MPa(k.bending)], [t("Torsional stress, rated / breakdown torque", "Torsionsspannung, Bemessungs- / Kippmoment"), num(k.torsion / 1e6, 0) + " / " + MPa(k.peak)],
        [t("Pressure on the key", "Flächenpressung der Passfeder"), MPa(k.key)], [t("Rotor sag from its own weight", "Durchhang des Läufers durch sein Gewicht"), num(k.sag * 1e6, 1) + " µm"], [t("First bending critical speed (stiff bearings)", "Erste biegekritische Drehzahl (starre Lager)"), num(k.critical / 1000, 0) + t(",000 ", ".000 ") + rpm()],
      ]} />
      {k.life < 20000 && <p className="warnbox">{t("The bearing would not reach 20,000 h. A roller bearing, a larger pulley or a coupling reduces the problem.", "Das Lager erreicht keine 20.000 h. Ein Rollenlager, eine größere Riemenscheibe oder eine Kupplung entschärft das Problem.")}</p>}
      <Formula>L10h = 10⁶ / (60 · n) · (C / P)³ &nbsp; C = {num(55.3, 1)} kN</Formula>
      <p className="note">{t("Basic life after ISO 281 for bearing size 6309. Grease, dirt, heat, notches at the key and magnetic pull are not included.", "Nominelle Lebensdauer nach ISO 281 für Lagergröße 6309. Fett, Schmutz, Wärme, Kerben an der Passfeder und magnetischer Zug sind nicht enthalten.")}</p>
    </section>
  );
}
export function Design() {
  useUI((s) => s.lang);
  return <><PageHead title={t("Design check", "Auslegung prüfen")}>{t("How close is this simulator to a real motor? Here the numbers are compared.", "Wie nah ist dieser Simulator an einem echten Motor? Hier stehen die Zahlen im Vergleich.")}</PageHead><Compare /><Drawn /><Shaft /></>;
}
