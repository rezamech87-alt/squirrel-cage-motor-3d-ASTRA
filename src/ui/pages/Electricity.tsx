import { useState } from "react";
import { num, t, useLang } from "../../i18n";
import { energyKWh, lineAndPhase, lineCurrent, ohm, peak, phaseValue, powers, pwm } from "../../sim/electric";
import { TAU } from "../../sim/machine";
import { useUI } from "../../store";
import { Formula, KV, PageHead, Seg, Slider } from "../kit";
import { go } from "../nav";

const COL = ["var(--phu)", "var(--phv)", "var(--phw)"];
type P = { title: string; text: string; more: string; children: React.ReactNode };
const Lesson = ({ title, text, more, children }: P) => { const adv = useUI((s) => s.level === "advanced"); return <article className="stack lesson"><h2>{title}</h2><p>{text}</p>{children}{adv ? <p className="note">{more}</p> : <details><summary style={{ cursor: "pointer", fontWeight: 600 }}>{t("Learn more", "Mehr erfahren")}</summary><p className="note" style={{ marginTop: 6 }}>{more}</p></details>}</article>; };
const path = (f: (x: number) => number, w: number, y0: number, h: number, n = 240) => Array.from({ length: n + 1 }, (_, i) => `${i ? "L" : "M"}${((i / n) * w).toFixed(1)},${(y0 - f(i / n) * h).toFixed(1)}`).join("");
const Plot = ({ children, h = 190, label }: { children: React.ReactNode; h?: number; label: string }) => <div className="well"><svg viewBox={`0 0 640 ${h}`} role="img" aria-label={label}>{children}</svg></div>;

function Ohm() {
  const [u, setU] = useState(230), [r, setR] = useState(46), [h, setH] = useState(3), { i, p } = ohm(u, r), dur = Math.max(0.15, 3 / Math.max(0.3, i));
  return (
    <Lesson title={t("Voltage, current, resistance", "Spannung, Strom, Widerstand")} text={t("Voltage pushes, current flows, resistance slows it down. A water pipe is a good picture: pressure, flow and a narrow section.", "Spannung drückt, Strom fließt, Widerstand bremst. Ein Wasserrohr ist ein gutes Bild: Druck, Durchfluss und Engstelle.")}
      more={t("Power tells how fast energy is used, energy is power multiplied by time. A motor's copper loss is current squared times resistance, so twice the current makes four times the heat. In AC circuits, coils also oppose the current without using power (reactance).", "Leistung sagt, wie schnell Energie umgesetzt wird; Energie ist Leistung mal Zeit. Die Kupferverluste eines Motors sind Strom zum Quadrat mal Widerstand: Doppelter Strom ergibt vierfache Wärme. In Wechselstromkreisen bremsen Spulen den Strom zusätzlich, ohne Leistung zu verbrauchen (Reaktanz).")}>
      <Plot label={t("Circuit with source and resistor", "Stromkreis mit Quelle und Widerstand")} h={170}>
        <path d="M90,30 H540 V140 H90 Z" fill="none" stroke="#51606a" strokeWidth={5} />
        <path key={dur.toFixed(2)} d="M90,30 H540 V140 H90 Z" fill="none" stroke="#f3b03a" strokeWidth={5} strokeDasharray="8 4" style={{ animation: `flow ${dur}s linear infinite` }} />
        <circle cx={90} cy={85} r={28} fill="#fff" stroke="#51606a" strokeWidth={4} /><text x={90} y={91} textAnchor="middle" fontSize={18}>{num(u)} V</text>
        <rect x={516} y={48} width={48} height={74} rx={3} fill={`rgb(${Math.min(255, 150 + p / 12)}, ${Math.max(70, 150 - p / 25)}, ${Math.max(50, 140 - p / 20)})`} stroke="#51606a" strokeWidth={3} /><text x={504} y={91} textAnchor="end" fontSize={18}>{num(r)} Ω</text>
        <text x={315} y={22} textAnchor="middle" fontSize={18}>I = {num(i, 1)} A</text>
      </Plot>
      <div className="cols tight"><Slider label={t("Voltage U", "Spannung U")} unit="V" value={u} min={10} max={400} step={5} onChange={setU} /><Slider label={t("Resistance R", "Widerstand R")} unit="Ω" value={r} min={10} max={200} onChange={setR} /><Slider label={t("Time", "Zeit")} unit="h" value={h} min={0.5} max={24} step={0.5} onChange={setH} /></div>
      <Formula>I = U / R = {num(i, 2)} A &nbsp;&nbsp; P = U · I = {num(p)} W &nbsp;&nbsp; E = P · t = {num(energyKWh(p, h), 2)} kWh</Formula>
    </Lesson>
  );
}
function AcDc() {
  const [f, setF] = useState(50), [u, setU] = useState(230), y = 100, k = 82 / peak(400), T = 0.04;
  return (
    <Lesson title={t("Direct and alternating current", "Gleichstrom und Wechselstrom")} text={t("Direct current always flows the same way. Alternating current changes direction many times per second. The frequency counts the full cycles per second.", "Gleichstrom fließt immer in dieselbe Richtung. Wechselstrom wechselt viele Male pro Sekunde die Richtung. Die Frequenz zählt die vollen Perioden je Sekunde.")}
      more={t("The usual voltage figure is the RMS value: the direct voltage that would heat a resistor equally. The peak of a sine wave is √2 times higher, which matters for insulation.", "Die übliche Spannungsangabe ist der Effektivwert: die Gleichspannung, die einen Widerstand gleich stark erwärmt. Der Scheitelwert einer Sinuskurve ist um √2 höher; das zählt für die Isolierung.")}>
      <Plot label={t("Direct and alternating voltage over 40 milliseconds", "Gleich- und Wechselspannung über 40 Millisekunden")}>
        <line x1={0} x2={640} y1={y} y2={y} stroke="var(--line)" /><line x1={0} x2={640} y1={y - u * k} y2={y - u * k} stroke="#2b9a5b" strokeWidth={2.6} strokeDasharray="8 5" /><path d={path((x) => phaseValue(u, TAU * f * x * T), 640, y, k)} fill="none" stroke="#2f6fe0" strokeWidth={2.8} />
        <text x={634} y={y - u * k + 17} textAnchor="end" fontSize={15}>{t("DC with equal heating", "Gleichspannung mit gleicher Wärme")}: {num(u)} V</text><text x={6} y={y + 16} fontSize={14}>0</text><text x={634} y={y + 16} textAnchor="end" fontSize={14}>40 ms</text>
      </Plot>
      <div className="cols tight"><Slider label={t("Frequency", "Frequenz")} unit="Hz" value={f} min={0} max={100} onChange={setF} /><Slider label={t("RMS voltage", "Effektivwert")} unit="V" value={u} min={50} max={400} step={5} onChange={setU} /></div>
      <KV rows={[[t("Duration of one cycle", "Dauer einer Periode"), f ? num(1000 / f, 1) + " ms" : "–"], [t("Peak voltage (√2 × RMS)", "Scheitelspannung (√2 × Effektivwert)"), num(peak(u)) + " V"]]} />
    </Lesson>
  );
}
function ThreePhase() {
  const [wt, setWt] = useState(40), [mode, setMode] = useState<"1" | "3">("3"), y = 92, a = (wt * Math.PI) / 180, v = [0, 1, 2].map((p) => phaseValue(230, a, p)), ph = mode === "3" ? [0, 1, 2] : [0];
  const pw = (x: number) => ph.reduce((s, p) => s + Math.sin(TAU * x - (p * TAU) / 3) ** 2 * 2, 0) / 3;
  return (
    <Lesson title={t("One phase or three", "Eine Phase oder drei")} text={t("Three-phase supply is three alternating voltages, each a third of a cycle behind the previous one. This order is what makes a field rotate.", "Drehstrom besteht aus drei Wechselspannungen, jede um ein Drittel der Periode hinter der vorigen. Diese Reihenfolge lässt ein Feld rotieren.")}
      more={t("In a balanced system the three values add up to zero at every moment, so no return conductor is needed. The total power is constant. Single-phase power pulsates at twice the supply frequency, which a motor feels as torque ripple. Swapping two phases reverses the direction of the field.", "Im symmetrischen System ist die Summe der drei Werte jederzeit null, ein Rückleiter ist nicht nötig. Die Gesamtleistung ist konstant. Einphasige Leistung pulsiert mit doppelter Netzfrequenz, was ein Motor als Drehmomentwelligkeit spürt. Zwei vertauschte Phasen kehren die Drehrichtung des Feldes um.")}>
      <Seg label={t("Number of phases", "Phasenzahl")} value={mode} onChange={setMode} options={[["1", t("Single-phase", "Einphasig")], ["3", t("Three-phase", "Dreiphasig")]]} />
      <Plot h={270} label={t("Phase voltages, phasors and power", "Strangspannungen, Zeiger und Leistung")}>
        <line x1={0} x2={440} y1={y} y2={y} stroke="var(--line)" />{ph.map((p) => <path key={p} d={path((x) => phaseValue(230, TAU * x, p), 440, y, 80 / peak(230))} fill="none" stroke={COL[p]} strokeWidth={2.8} />)}
        <line x1={(wt / 360) * 440} x2={(wt / 360) * 440} y1={4} y2={262} stroke="var(--ink)" strokeWidth={1.4} />{ph.map((p) => <circle key={p} cx={(wt / 360) * 440} cy={y - (v[p] * 80) / peak(230)} r={5.5} fill={COL[p]} stroke="#fff" strokeWidth={1.5} />)}
        <circle cx={545} cy={y} r={80} fill="none" stroke="var(--line)" />{ph.map((p) => { const q = a - (p * TAU) / 3; return <g key={p}><line x1={545} y1={y} x2={545 + 80 * Math.cos(q)} y2={y - 80 * Math.sin(q)} stroke={COL[p]} strokeWidth={4} /><text x={545 + 66 * Math.cos(q + 0.2)} y={y - 66 * Math.sin(q + 0.2) + 5} fontSize={16} textAnchor="middle">{"UVW"[p]}</text></g>; })}
        <text x={0} y={205} fontSize={15}>{t("Power into resistors", "Leistung in Widerständen")}</text><path d={path(pw, 440, 262, mode === "3" ? 40 : 60) + " L440,262 L0,262 Z"} fill="#d9691a55" stroke="#d9691a" strokeWidth={2} />
      </Plot>
      <Slider label={t("Moment in the cycle", "Zeitpunkt in der Periode")} unit="°" value={wt} min={0} max={360} onChange={setWt} />
      <KV rows={ph.map((p) => [`u ${"UVW"[p]}`, num(v[p]) + " V"] as [string, string]).concat(mode === "3" ? [[t("Sum of all three", "Summe aller drei"), num(v[0] + v[1] + v[2]) + " V"]] : [])} />
    </Lesson>
  );
}
function StarDelta() {
  const [c, setC] = useState<"star" | "delta">("star"), [u, setU] = useState(400), r = lineAndPhase(u, 20, c);
  const N: [number, number][] = [[200, 24], [310, 196], [90, 196]], O: [number, number] = [200, 139];
  const coil = (a: [number, number], b: [number, number], col: string, k: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), g = (Math.atan2(dy, dx) * 180) / Math.PI; return <g key={k}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={col} strokeWidth={3} /><g transform={`translate(${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2}) rotate(${g})`}><rect x={-l * 0.27} y={-9} width={l * 0.54} height={18} fill={col} rx={3} /></g></g>; };
  return (
    <Lesson title={t("Line and phase values", "Leiter- und Stranggrößen")} text={t("Line voltage is measured between two supply conductors. Phase voltage is what one winding receives. In star they differ, in delta they are equal.", "Die Leiterspannung liegt zwischen zwei Netzleitern. Die Strangspannung liegt an einer Wicklung. Im Stern sind sie verschieden, im Dreieck gleich.")}
      more={t("Star: phase voltage is line voltage divided by √3, currents are equal. Delta: voltages are equal, line current is √3 times the phase current. The same winding takes three times the line current in delta. Motor nameplates give line values.", "Stern: Strangspannung gleich Leiterspannung durch √3, Ströme gleich. Dreieck: Spannungen gleich, Leiterstrom gleich √3 mal Strangstrom. Dieselbe Wicklung nimmt im Dreieck den dreifachen Leiterstrom auf. Typenschilder nennen Leiterwerte.")}>
      <Seg label={t("Connection", "Schaltung")} value={c} onChange={setC} options={[["star", t("Star", "Stern")], ["delta", t("Delta", "Dreieck")]]} />
      <Plot h={220} label={c === "star" ? t("Star connection", "Sternschaltung") : t("Delta connection", "Dreieckschaltung")}>
        {c === "star" ? N.map((n, i) => coil(n, O, COL[i], i)) : N.map((n, i) => coil(n, N[(i + 1) % 3], COL[i], i))}{N.map((n, i) => <g key={i}><circle cx={n[0]} cy={n[1]} r={6} fill="var(--ink)" /><text x={n[0] + (i === 2 ? -26 : 14)} y={n[1] + 6} fontSize={17}>L{i + 1}</text></g>)}
        <text x={390} y={70} fontSize={17}>{t("Line voltage", "Leiterspannung")} {num(r.uLine)} V</text><text x={390} y={98} fontSize={17}>{t("Phase voltage", "Strangspannung")} {num(r.uPh)} V</text><text x={390} y={134} fontSize={17}>{t("Line current", "Leiterstrom")} {num(r.iLine, 1)} A</text><text x={390} y={162} fontSize={17}>{t("Phase current", "Strangstrom")} {num(r.iPh, 1)} A</text>
      </Plot>
      <Slider label={t("Line voltage", "Leiterspannung")} unit="V" value={u} min={100} max={690} step={10} onChange={setU} /><p className="note">{t("Example winding with 20 Ω per phase. Circuit diagram for learning, not a wiring instruction.", "Beispielwicklung mit 20 Ω je Strang. Schaltbild zum Lernen, keine Anschlussanleitung.")}</p>
    </Lesson>
  );
}
function Triangle() {
  const [pf, setPf] = useState(0.85), [i, setI] = useState(28), r = powers(400, i, pf), k = 330 / Math.max(r.s, 1), px = r.p * k, qy = Math.min(190, r.q * k), y = 205;
  return (
    <Lesson title={t("Active, reactive and apparent power", "Wirk-, Blind- und Scheinleistung")} text={t("Active power does the work. Reactive power swings back and forth to build the magnetic field. Together they make the apparent power that cables and transformers must carry.", "Wirkleistung leistet die Arbeit. Blindleistung pendelt hin und her und baut das Magnetfeld auf. Zusammen ergeben sie die Scheinleistung, die Kabel und Transformatoren tragen müssen.")}
      more={t("The power factor cos φ is active divided by apparent power for sinusoidal values. An induction motor needs almost the same reactive power at every load, so its power factor is poor at light load. With distorted currents the true power factor is lower than cos φ.", "Der Leistungsfaktor cos φ ist bei Sinusgrößen Wirk- durch Scheinleistung. Ein Asynchronmotor braucht bei jeder Last fast die gleiche Blindleistung, deshalb ist sein Leistungsfaktor bei kleiner Last schlecht. Bei verzerrten Strömen liegt der tatsächliche Leistungsfaktor unter cos φ.")}>
      <Plot h={230} label={t("Power triangle", "Leistungsdreieck")}>
        <path d={`M60,${y} h${px} v${-qy} Z`} fill="#0b6a8014" /><line x1={60} y1={y} x2={60 + px} y2={y} stroke="#2b9a5b" strokeWidth={6} /><line x1={60 + px} y1={y} x2={60 + px} y2={y - qy} stroke="#7b5cc4" strokeWidth={6} /><line x1={60} y1={y} x2={60 + px} y2={y - qy} stroke="var(--ink)" strokeWidth={4} />
        <text x={420} y={90} fontSize={17}>P = {num(r.p / 1000, 1)} kW</text><rect x={404} y={78} width={9} height={12} fill="#2b9a5b" /><text x={420} y={118} fontSize={17}>Q = {num(r.q / 1000, 1)} kvar</text><rect x={404} y={106} width={9} height={12} fill="#7b5cc4" /><text x={420} y={146} fontSize={17}>S = {num(r.s / 1000, 1)} kVA</text><rect x={404} y={134} width={9} height={12} fill="var(--ink)" /><text x={420} y={174} fontSize={17}>φ = {num((r.phi * 180) / Math.PI)}°</text>
      </Plot>
      <div className="cols tight"><Slider label={t("Power factor cos φ", "Leistungsfaktor cos φ")} value={pf} min={0.2} max={1} step={0.01} onChange={setPf} /><Slider label={t("Line current", "Leiterstrom")} unit="A" value={i} min={5} max={100} onChange={setI} /></div>
      <Formula>S = √3 · U · I &nbsp;&nbsp; P = S · cos φ &nbsp;&nbsp; Q = √(S² − P²)</Formula>
    </Lesson>
  );
}
function Pwm() {
  const [m, setM] = useState(0.8), udc = 565, w = pwm(udc, m, 15, 1500), y = 100, k = 80 / udc;
  return (
    <Lesson title={t("Sine wave or converter pulses", "Sinus oder Umrichterpulse")} text={t("The grid delivers a smooth sine wave. A frequency converter switches a direct voltage on and off very quickly. The motor winding smooths the current, so mainly the slow sine wave inside the pulses creates torque.", "Das Netz liefert eine glatte Sinuskurve. Ein Frequenzumrichter schaltet eine Gleichspannung sehr schnell ein und aus. Die Motorwicklung glättet den Strom, sodass vor allem die langsame Sinuswelle in den Pulsen das Drehmoment bildet.")}
      more={t("Formulas such as P = √3 · U · I · cos φ hold for sinusoidal values. For converter output use the fundamental voltage. A simple multimeter can read the pulses wrongly. The steep pulse edges also stress the insulation and can drive currents through the bearings.", "Formeln wie P = √3 · U · I · cos φ gelten für Sinusgrößen. Am Umrichterausgang zählt die Grundschwingung. Ein einfaches Multimeter kann die Pulse falsch anzeigen. Die steilen Flanken belasten außerdem die Isolierung und können Ströme durch die Lager treiben.")}>
      <Plot label={t("Converter output voltage and its fundamental", "Umrichter-Ausgangsspannung und ihre Grundschwingung")}>
        <line x1={0} x2={640} y1={y} y2={y} stroke="var(--line)" /><path d={w.u.map((v, i) => `${i ? "L" : "M"}${((i / w.u.length) * 640).toFixed(1)},${(y - v * k).toFixed(1)}`).join("")} fill="#2f6fe022" stroke="#2f6fe0" strokeWidth={1.2} /><path d={path((x) => peak(w.rms1) * Math.sin(TAU * x + w.phase), 640, y, k)} fill="none" stroke="#d9691a" strokeWidth={3.2} />
      </Plot>
      <p className="legend"><span><i style={{ background: "#2f6fe0" }} />{t("Pulses between two phases", "Pulse zwischen zwei Phasen")}</span><span><i style={{ background: "#d9691a" }} />{t("Fundamental wave", "Grundschwingung")}</span></p>
      <Slider label={t("Modulation", "Aussteuerung")} value={m} min={0.1} max={1} step={0.05} onChange={setM} />
      <KV rows={[[t("RMS value of the fundamental", "Effektivwert der Grundschwingung"), num(w.rms1) + " V"], [t("RMS value of all pulses", "Effektivwert aller Pulse"), num(w.rms) + " V"], [t("Direct voltage inside the converter", "Gleichspannung im Umrichter"), num(udc) + " V"]]} />
      <p className="note">{t("Simplified: 15 pulses per cycle. Real converters switch far more often.", "Vereinfacht: 15 Pulse je Periode. Echte Umrichter schalten viel häufiger.")}</p>
    </Lesson>
  );
}
const VOLT: [number, "lv" | "mv"][] = [[230, "lv"], [400, "lv"], [690, "lv"], [3300, "mv"], [6000, "mv"], [6600, "mv"], [10000, "mv"], [11000, "mv"], [13800, "mv"]];
function Voltages() {
  const [p, setP] = useState(500), max = lineCurrent(p * 1000, 230, 0.87, 0.95);
  return (
    <Lesson title={t("Low and high voltage", "Nieder- und Hochspannung")} text={t("The same power can come from high voltage with little current or low voltage with much current. Large motors use high voltage because the cables and windings would otherwise become too thick.", "Dieselbe Leistung lässt sich mit hoher Spannung und wenig Strom oder niedriger Spannung und viel Strom übertragen. Große Motoren nutzen Hochspannung, weil Kabel und Wicklungen sonst zu dick würden.")}
      more={t("In IEC practice, low voltage means up to 1,000 V AC. Motor makers usually call everything above that high voltage, while grid engineers and many drive makers say medium voltage for roughly 1 to 36 kV. American usage has its own limits. Always state the actual voltage. Not every combination of power, voltage, pole number and frame exists.", "Nach IEC-Praxis bedeutet Niederspannung bis 1.000 V Wechselspannung. Motorenhersteller nennen meist alles darüber Hochspannung, Netzplaner und viele Umrichterhersteller sagen für etwa 1 bis 36 kV Mittelspannung. In Amerika gelten eigene Grenzen. Deshalb immer die tatsächliche Spannung angeben. Nicht jede Kombination aus Leistung, Spannung, Polzahl und Baugröße gibt es.")}>
      <Slider label={t("Shaft power", "Wellenleistung")} unit="kW" value={p} min={50} max={5000} step={50} onChange={setP} />
      <table><thead><tr><th>{t("Voltage", "Spannung")}</th><th className="n">{t("Line current", "Leiterstrom")}</th><th style={{ width: "45%", paddingLeft: 16 }} /></tr></thead><tbody>{VOLT.map(([u, k]) => { const i = lineCurrent(p * 1000, u, 0.87, 0.95); return <tr key={u}><td>{u < 1000 ? num(u) + " V" : num(u / 1000, u % 1000 ? 1 : 0) + " kV"}</td><td className="n">{num(i, i < 20 ? 1 : 0)} A</td><td style={{ paddingLeft: 16, verticalAlign: "middle" }}><div className="bar"><i style={{ width: `${(i / max) * 100}%`, background: k === "lv" ? "#d9691a" : "#0b6a80" }} /></div></td></tr>; })}</tbody></table>
      <p className="note">{t("Calculated with cos φ = 0.87 and 95 % efficiency. A size comparison, not a motor offer: several of these combinations are not built.", "Gerechnet mit cos φ = 0,87 und 95 % Wirkungsgrad. Ein Größenvergleich, kein Motorangebot: Einige dieser Kombinationen werden nicht gebaut.")}</p>
    </Lesson>
  );
}
const LESSONS: [string, string, string, () => React.JSX.Element][] = [["ohm", "Voltage, current, power", "Spannung, Strom, Leistung", Ohm], ["acdc", "Direct and alternating", "Gleich- und Wechselstrom", AcDc], ["three", "Three phases", "Drei Phasen", ThreePhase], ["line", "Line and phase", "Leiter und Strang", StarDelta], ["power", "Power factor", "Leistungsfaktor", Triangle], ["pwm", "Sine and pulses", "Sinus und Pulse", Pwm], ["volt", "Voltage levels", "Spannungsebenen", Voltages]];
export function Electricity() {
  useLang(); const [id, setId] = useState("ohm"), i = LESSONS.findIndex((l) => l[0] === id), C = LESSONS[i][3];
  return (
    <>
      <PageHead title={t("Electricity basics", "Grundlagen der Elektrizität")}>{t("Seven short lessons. Move the sliders and see what changes.", "Sieben kurze Lektionen. Bewegen Sie die Regler und sehen Sie, was sich ändert.")}</PageHead>
      <div className="academy">
        <ul className="tree wide">{LESSONS.map(([k, en, de]) => <li key={k}><button type="button" aria-current={k === id} onClick={() => setId(k)}>{t(en, de)}</button></li>)}</ul>
        <select className="narrow" aria-label={t("Lesson", "Lektion")} value={id} onChange={(e) => setId(e.target.value)}>{LESSONS.map(([k, en, de]) => <option key={k} value={k}>{t(en, de)}</option>)}</select>
        <div className="stack" style={{ maxWidth: 820 }}><C key={id} /><div className="row" style={{ marginTop: 20 }}>
          <button type="button" className="btn" disabled={i === 0} onClick={() => setId(LESSONS[i - 1][0])}>{t("Previous", "Zurück")}</button>
          {i < LESSONS.length - 1 ? <button type="button" className="btn primary" onClick={() => setId(LESSONS[i + 1][0])}>{t("Next lesson", "Nächste Lektion")}</button> : <button type="button" className="btn primary" onClick={() => go("field")}>{t("On to the magnetic field", "Weiter zum Magnetfeld")}</button>}
        </div></div>
      </div>
    </>
  );
}
