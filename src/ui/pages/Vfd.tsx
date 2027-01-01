import { useState } from "react";
import { num, rpm, t } from "../../i18n";
import { Mode, dcMean, envelope, rectified, response } from "../../sim/drive";
import { peak, pwm } from "../../sim/electric";
import { Control, DRIVE_EFF, maxFrequency } from "../../sim/engine";
import { FN, TAU } from "../../sim/machine";
import { configure, engine, run, useUI } from "../../store";
import { Chart } from "../Chart";
import { Check, Formula, KV, PageHead, Seg, Slider, Tabs } from "../kit";
import { LoadControls, StartStop, StatusBox } from "../MotorPanels";

const line = (f: (x: number) => number, w: number, y: number, k: number, n = 300) => Array.from({ length: n + 1 }, (_, i) => `${i ? "L" : "M"}${((i / n) * w).toFixed(1)},${(y - f(i / n) * k).toFixed(1)}`).join("");
const BLOCKS: [string, string, string, string, string][] = [
  ["in", "AC input", "Netzeingang", "The grid delivers three sine waves with fixed frequency.", "Das Netz liefert drei Sinuswellen mit fester Frequenz."],
  ["rec", "Rectifier", "Gleichrichter", "Six diodes always pass on the highest line voltage. The result is a direct voltage with small ripples.", "Sechs Dioden lassen immer die höchste Leiterspannung durch. So entsteht eine Gleichspannung mit kleiner Welligkeit."],
  ["dc", "DC link capacitor", "Zwischenkreis\u00adkondensator", "The capacitor smooths the voltage on the DC bus and stores a little energy. It can stay charged after switching off.", "Der Kondensator glättet die Spannung auf der Gleichspannungsschiene und speichert etwas Energie. Er kann nach dem Abschalten geladen bleiben."],
  ["inv", "Inverter", "Wechselrichter", "Six fast switches connect each motor phase to plus or minus, thousands of times per second.", "Sechs schnelle Schalter verbinden jede Motorphase mit Plus oder Minus, tausende Male pro Sekunde."],
  ["fil", "Output filter (optional)", "Ausgangsfilter (optional)", "Softens the steep voltage edges. Useful for long cables or older insulation.", "Mildert die steilen Spannungsflanken. Sinnvoll bei langen Kabeln oder älterer Isolierung."],
  ["mot", "Output terminals and motor", "Ausgangsklemmen und Motor", "The winding is inductive and smooths the current. The current looks almost like a sine wave.", "Die Wicklung ist induktiv und glättet den Strom. Der Strom sieht fast wie ein Sinus aus."],
];
function Inside() {
  useUI((s) => s.revision); useUI((s) => s.tick >> 1); const [sel, setSel] = useState("inv"), [fsw, setFsw] = useState(1), e = engine, m = e.machine, f = e.cfg.starter === "vfd" && e.on ? e.fOut : e.cfg.f, u = m.un, udc = dcMean(u), mi = Math.min(1, f / FN), T = 0.04;
  const ratio = Math.max(3, Math.round((fsw * 1000) / f)), w = pwm(udc, mi, ratio, Math.min(6000, ratio * 60)), at = (x: number) => w.u[Math.floor((((x * T * f) % 1) + 1) % 1 * w.u.length)], k = 40 / (u * 1.5), b = BLOCKS.find((q) => q[0] === sel)!;
  const rows: [string, string, React.ReactNode, string][] = [
    [t("Grid voltage", "Netzspannung"), "in", <>{[0, 1, 2].map((p) => <path key={p} d={line((x) => peak(u) * Math.sin(TAU * 50 * x * T - (p * TAU) / 3), 640, 48, k)} stroke={["var(--phu)", "var(--phv)", "var(--phw)"][p]} fill="none" strokeWidth={2} />)}</>, "50 Hz"],
    [t("Behind the rectifier", "Nach dem Gleichrichter"), "rec", <path d={line((x) => rectified(u, 50 * x * T), 640, 88, k)} stroke="#c8281a" fill="none" strokeWidth={2} />, num(peak(u)) + " V " + t("peak", "Spitze")],
    [t("DC link", "Zwischenkreis"), "dc", <path d={line((x) => udc + (rectified(u, 50 * x * T) - udc) * 0.12, 640, 88, k)} stroke="#c8281a" fill="none" strokeWidth={2.6} />, "≈ " + num(udc) + " V DC"],
    [t("Pulses to the motor", "Pulse zum Motor"), "inv", <><path d={line(at, 640, 48, k, 2400)} stroke="#2f6fe0" fill="none" strokeWidth={1} /><path d={line((x) => peak(w.rms1) * Math.sin(TAU * f * x * T + w.phase), 640, 48, k)} stroke="#d9691a" fill="none" strokeWidth={2.6} /></>, num(fsw, 1) + " kHz"],
    [t("Motor current", "Motorstrom"), "mot", <path d={line((x) => Math.sin(TAU * f * x * T - 0.6) + (0.09 / fsw) * Math.sin(TAU * f * ratio * x * T), 640, 48, 34, 900)} stroke="#c98f00" fill="none" strokeWidth={2.4} />, num(f, 1) + " Hz"],
  ];
  return (
    <div className="stack">
      <div className="well scroll"><svg className="pic" viewBox="0 0 900 190" style={{ minWidth: 760 }} role="img" aria-label={t("Inside a frequency converter", "Im Inneren eines Frequenzumrichters")}>
        <rect x={150} y={8} width={596} height={174} fill="#e9eeee" stroke="#81909a" /><text x={160} y={26}>{t("Converter cabinet", "Umrichterschrank")}</text>
        <path d="M60,82 H840" stroke="#51606a" strokeWidth={3} />{e.on && <path className="flow" d="M60,82 H840" stroke="#e0a800" strokeWidth={4} fill="none" />}
        {BLOCKS.map(([id, en, de], i) => <g key={id} onClick={() => setSel(id)} style={{ cursor: "pointer" }}><rect x={12 + i * 150} y={46} width={126} height={72} rx={3} fill={sel === id ? "#d3e5e9" : "#fff"} stroke={sel === id ? "#0b6a80" : "#81909a"} strokeWidth={2} strokeDasharray={id === "fil" ? "6 4" : undefined} /><foreignObject x={16 + i * 150} y={62} width={118} height={52}><p style={{ textAlign: "center", fontWeight: 600, fontSize: 14, lineHeight: 1.2 }}>{t(en, de)}</p></foreignObject></g>)}
        <rect x={312} y={134} width={270} height={18} fill="#aab4b5" /><text x={447} y={148} textAnchor="middle" className="s">{t("Heat sink and fan", "Kühlkörper und Lüfter")}</text><rect x={312} y={156} width={270} height={20} fill="#fff" stroke="#81909a" /><text x={447} y={171} textAnchor="middle" className="s">{t("Control unit", "Regelungseinheit")}</text>
      </svg></div>
      <div className="row">{BLOCKS.map(([id, en, de]) => <button key={id} type="button" className="btn" aria-pressed={sel === id} onClick={() => setSel(id)}>{t(en, de)}</button>)}</div>
      <p><strong>{t(b[1], b[2])}.</strong> {t(b[3], b[4])}</p>
      <div className="duo"><div className="stack">
        <StartStop /><StatusBox />
        <Slider label={t("Motor frequency", "Motorfrequenz")} unit="Hz" value={e.cfg.f} min={5} max={maxFrequency(m)} onChange={(v) => configure({ f: v, starter: "vfd" })} />
        <Slider label={t("Switching frequency", "Schaltfrequenz")} unit="kHz" value={fsw} min={0.5} max={4} step={0.5} onChange={setFsw} />
        <Slider label={t("Ramp time to 50 Hz", "Rampenzeit bis 50 Hz")} unit="s" value={e.cfg.vfdRamp} min={1} max={30} onChange={(v) => configure({ vfdRamp: v })} />
        <Slider label={t("Current limit", "Stromgrenze")} unit={"× " + t("rated", "Bemessung")} value={e.cfg.vfdLimit} min={0.8} max={2} step={0.1} onChange={(v) => configure({ vfdLimit: v })} /><LoadControls />
        <KV rows={[[t("Field speed", "Felddrehzahl"), num((120 * f) / m.poles) + " " + rpm()], [t("Shaft speed", "Wellendrehzahl"), num(e.n) + " " + rpm()], [t("Fundamental voltage", "Grundschwingung der Spannung"), num(e.supply.u) + " V"], [t("Motor current", "Motorstrom"), num(e.op.i1, 1) + " A"], [t("Grid current", "Netzstrom"), num(e.cfg.starter === "vfd" ? e.iLine : 0, 1) + " A"], [t("Converter loss (assumed 3 %)", "Umrichterverlust (Annahme 3 %)"), num((e.on ? Math.max(0, e.op.pin) * (1 / DRIVE_EFF - 1) : 0) / 1000, 2) + " kW"]]} />
      </div><div className="stack">{rows.map(([n, id, g, r]) => <figure key={id} className="well" style={{ outline: sel === id ? "2px solid var(--accent)" : undefined, padding: "4px 10px" }}><figcaption className="row" style={{ justifyContent: "space-between" }}><span>{n}</span><strong style={{ fontFamily: "var(--cond)" }}>{r}</strong></figcaption><svg className="pic" viewBox="0 0 640 96" role="img" aria-label={n}><line x1={0} x2={640} y1={id === "rec" || id === "dc" ? 88 : 48} y2={id === "rec" || id === "dc" ? 88 : 48} stroke="var(--line)" />{g}</svg></figure>)}
        <p className="note">{t("40 milliseconds. The switching frequency is how often the switches change. The fundamental frequency (orange) is what the motor follows. The picture is a calculation, not a measurement.", "40 Millisekunden. Die Schaltfrequenz sagt, wie oft die Schalter wechseln. Der Motor folgt der Grundfrequenz (orange). Das Bild ist eine Rechnung, keine Messung.")}</p></div></div>
    </div>
  );
}
const MODES: [Mode, string, string, string, string][] = [["vf", "V/f control", "U/f-Steuerung", "Voltage follows frequency. No feedback: the speed falls by the slip when load comes. Simple, good for pumps and fans.", "Die Spannung folgt der Frequenz. Keine Rückführung: Bei Last sinkt die Drehzahl um den Schlupf. Einfach, gut für Pumpen und Lüfter."],
  ["sensorless", "Sensorless vector control", "Vektorregelung ohne Geber", "The drive calculates flux and torque from the measured current and corrects the slip. Weak close to standstill.", "Der Umrichter berechnet Fluss und Drehmoment aus dem gemessenen Strom und gleicht den Schlupf aus. Nahe Stillstand schwächer."],
  ["closed", "Closed-loop vector control", "Vektorregelung mit Geber", "An encoder reports the true speed. Fast, exact, and full torque is possible at standstill.", "Ein Drehgeber meldet die wahre Drehzahl. Schnell, genau und auch im Stillstand mit vollem Moment."]];
function Modes() {
  useUI((s) => s.revision); useUI((s) => s.tick >> 1); const c = engine.cfg, m = engine.machine, s = m.rated.s, M = MODES.find((x) => x[0] === c.control)!;
  const data = Array.from({ length: 200 }, (_, i) => { const x = (i / 199) * 0.8; return { t: x, vf: response("vf", x, s), sensorless: response("sensorless", x, s), closed: response("closed", x, s) }; }), fmax = maxFrequency(m);
  const vf = Array.from({ length: 60 }, (_, i) => { const f = (i / 59) * fmax; return { f, u: Math.min(1, f / FN) * 100, uc: Math.min(100, Math.min(1, f / FN) * 100 + 5 * Math.max(0, 1 - f / FN)), flux: f < 1 ? 100 : Math.min(1, FN / f) * 100 }; });
  return (
    <div className="stack">
      <Seg label={t("Control method", "Regelverfahren")} value={c.control} onChange={(v: Control) => { configure({ control: v, starter: "vfd" }); }} options={MODES.map(([k, en, de]) => [k, t(en, de)])} />
      <p>{t(M[3], M[4])}</p>
      <div className="cols">
        <div className="stack"><h2>{t("Voltage and flux over frequency", "Spannung und Fluss über der Frequenz")}</h2><Chart data={vf} x="f" xLabel={t("Frequency in Hz", "Frequenz in Hz")} yLabel="%" yMax={110} curves={[{ key: "uc", name: t("Voltage with low-speed boost", "Spannung mit Anhebung"), color: "#7b5cc4", unit: "%", digits: 0 }, { key: "u", name: t("Voltage", "Spannung"), color: "#51606a", dash: "5 4", unit: "%", digits: 0 }, { key: "flux", name: t("Flux", "Fluss"), color: "#0b6a80", unit: "%", digits: 0 }]} vlines={[{ x: FN, label: t("base", "Eckpunkt") }]} /><p className="note">{t("At low frequency the winding resistance uses up part of the voltage. The boost makes up for it. Vector control calculates it exactly.", "Bei kleiner Frequenz verbraucht der Wicklungswiderstand einen Teil der Spannung. Die Anhebung gleicht das aus. Die Vektorregelung berechnet sie genau.")}</p></div>
        <div className="stack"><h2>{t("Speed when the full load arrives", "Drehzahl beim Lastsprung auf 100 %")}</h2><Chart data={data} x="t" xDigits={1} xLabel={t("Time in s", "Zeit in s")} yLabel={t("% of set speed", "% der Solldrehzahl")} yMin={100 - s * 130} yMax={100 + s * 20} yDigits={1} curves={MODES.map(([k, en, de], i) => ({ key: k, name: t(en, de), color: ["#d9691a", "#7b5cc4", "#0b6a80"][i], width: c.control === k ? 3.4 : 1.6, unit: "%", digits: 2 }))} /><p className="note">{t("Conceptual shapes. Real drives differ by size, tuning and load.", "Schematische Verläufe. Echte Umrichter unterscheiden sich je nach Größe, Einstellung und Last.")}</p></div>
      </div>
      <KV rows={[[t("Set speed", "Solldrehzahl"), num((120 * c.f) / m.poles) + " " + rpm()], [t("Actual speed", "Istdrehzahl"), num(engine.n, 1) + " " + rpm()], [t("Output frequency", "Ausgangsfrequenz"), num(engine.fOut, 2) + " Hz"], [t("Torque", "Drehmoment"), num(engine.op.t) + " N·m"], [t("Flux", "Fluss"), num(engine.op.flux * 100) + " %"], [t("At current limit", "An der Stromgrenze"), engine.limited ? t("yes", "ja") : t("no", "nein")]]} />
      <div className="row"><button type="button" className="btn primary" onClick={() => run((e) => { e.configure({ starter: "vfd", load: "conveyor", level: 0.1 }); if (!e.on) e.start(); })}>{t("Light load", "Kleine Last")}</button><button type="button" className="btn primary" onClick={() => run((e) => { e.configure({ starter: "vfd", load: "conveyor", level: 1 }); if (!e.on) e.start(); })}>{t("Full load", "Volle Last")}</button><StartStop /></div>
      <p className="note">{t("Manufacturers use their own names and parameters. None of them are reproduced here.", "Hersteller verwenden eigene Namen und Parameter. Hier wird nichts davon wiedergegeben.")}</p>
    </div>
  );
}
function Envelope() {
  useUI((s) => s.revision); useUI((s) => s.tick >> 1); const [sep, setSep] = useState(false), c = engine.cfg, m = engine.machine, k = engine.points().breakdown.t / m.tn, fm = maxFrequency(m);
  const data = Array.from({ length: 90 }, (_, i) => { const f = 2 + (i / 89) * (fm - 2), q = envelope(f, { ...engine.cool, cooling: sep ? "IC416" : c.cooling }, k); return { f, T: q.thermal * 100, S: q.short * 100, P: q.power * 100, I: q.ideal * 100 }; }), now = engine.cfg.starter === "vfd" && engine.on;
  return (
    <div className="stack">
      <p>{t("Up to the base frequency the drive keeps the flux constant, so the motor can give the same torque at every speed. Above it the voltage cannot rise further. The flux gets weaker, torque falls and the power stays about constant.", "Bis zur Eckfrequenz hält der Umrichter den Fluss konstant, der Motor kann also bei jeder Drehzahl dasselbe Drehmoment liefern. Darüber kann die Spannung nicht weiter steigen. Der Fluss wird schwächer, das Drehmoment sinkt und die Leistung bleibt etwa konstant.")}</p>
      <Chart data={data} x="f" height={330} xLabel={t("Frequency in Hz", "Frequenz in Hz")} yLabel="%" yMax={180} vlines={[{ x: FN, label: t("base frequency", "Eckfrequenz") }]} curves={[{ key: "S", name: t("Short-time torque", "Kurzzeitmoment"), color: "#e3a878", unit: "%", digits: 0 }, { key: "I", name: t("Ideal continuous torque", "Ideales Dauermoment"), color: "#81909a", dash: "5 4", unit: "%", digits: 0 }, { key: "T", name: t("Continuous torque with this cooling", "Dauermoment mit dieser Kühlung"), color: "#d9691a", width: 3, unit: "%", digits: 0 }, { key: "P", name: t("Shaft power", "Wellenleistung"), color: "#2b9a5b", unit: "%", digits: 0 }]} dots={now ? [{ x: engine.fOut, y: (engine.op.tShaft / m.tn) * 100, color: "#d9691a" }] : []} />
      <Check label={t("Use a separately driven fan (IC416)", "Fremdlüfter verwenden (IC416)")} on={sep || c.cooling === "IC416"} onChange={setSep} />
      <div className="cols tight"><Slider label={t("Motor frequency", "Motorfrequenz")} unit="Hz" value={c.f} min={5} max={fm} onChange={(f) => configure({ f, starter: "vfd" })} /><LoadControls /></div><StartStop />
      <Formula>P = T · ω &nbsp;&nbsp; {t("Flux", "Fluss")} ~ U / f &nbsp;&nbsp; T<sub>max</sub> ~ (U / f)²</Formula>
      <p className="note">{t(`Highest frequency for this motor: ${fm} Hz, limited by the fictional permissible speed of ${num(m.nMax)} rpm. The range above base speed is never unlimited: breakdown torque falls with the square, and rotor, bearings and couplings have a mechanical speed limit.`, `Höchste Frequenz für diesen Motor: ${fm} Hz, begrenzt durch die fiktive zulässige Drehzahl von ${num(m.nMax)} 1/min. Der Bereich über der Eckdrehzahl ist nie unbegrenzt: Das Kippmoment sinkt quadratisch, und Rotor, Lager und Kupplungen haben eine mechanische Drehzahlgrenze.`)}</p>
    </div>
  );
}
export function Vfd() {
  useUI((s) => s.lang); const [tab, setTab] = useState<"in" | "mode" | "env">("in");
  return (
    <>
      <PageHead title={t("Frequency converter", "Frequenzumrichter")}>{t("It turns the fixed grid into a supply with adjustable frequency and voltage. The field speed follows the frequency, and the rotor follows the field.", "Er macht aus dem festen Netz eine Versorgung mit einstellbarer Frequenz und Spannung. Die Felddrehzahl folgt der Frequenz, der Rotor folgt dem Feld.")}</PageHead>
      <Tabs label={t("Topic", "Thema")} value={tab} onChange={setTab} options={[["in", t("Inside the converter", "Im Umrichter")], ["mode", t("Control methods", "Regelverfahren")], ["env", t("Constant torque and power", "Konstantes Moment und Leistung")]]} />
      <div style={{ marginTop: 14 }}>{tab === "in" ? <Inside /> : tab === "mode" ? <Modes /> : <Envelope />}</div>
      {engine.cfg.starter !== "vfd" && <p className="warnbox" style={{ marginTop: 16 }}>{t("The motor is not on a converter now.", "Der Motor hängt gerade nicht am Umrichter.")} <button type="button" className="btn" onClick={() => configure({ starter: "vfd" })}>{t("Connect the converter", "Umrichter verwenden")}</button></p>}
    </>
  );
}
