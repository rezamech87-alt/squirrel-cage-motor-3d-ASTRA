import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { num, rpm, t } from "../../i18n";
import { polesFor } from "../../sim/electric";
import { POLES, syncSpeed } from "../../sim/machine";
import { maxFrequency } from "../../sim/engine";
import { configure, engine, useUI } from "../../store";
import { Formula, PageHead, Seg, Slider } from "../kit";

const C = ["#0b6a80", "#d9691a", "#2b9a5b", "#7b5cc4", "#b98500", "#81909a"];
export function SpeedPage() {
  useUI((s) => s.tick >> 1); useUI((s) => s.revision);
  const adv = useUI((s) => s.level === "advanced"), [f, setF] = useState(50), [p, setP] = useState(4), [want, setWant] = useState(980);
  const ns = syncSpeed(f, p), m = engine.machine, best = polesFor(want, 50).slice(0, 3);
  const data = Array.from({ length: 11 }, (_, i) => ({ f: i * 10, ...Object.fromEntries(POLES.map((q) => ["p" + q, syncSpeed(i * 10, q)])) }));
  const max = m.nMax, bars: [string, number, string, string][] = [
    [t("Synchronous speed", "Synchrondrehzahl"), engine.ns, "#0b6a80", t("Speed of the magnetic field. Set only by frequency and pole number.", "Drehzahl des Magnetfelds. Nur durch Frequenz und Polzahl bestimmt.")],
    [t("Rated shaft speed", "Bemessungsdrehzahl"), m.rated.n, "#2b9a5b", t("Speed at rated load, 50 Hz and rated voltage. Printed on the nameplate.", "Drehzahl bei Bemessungslast, 50 Hz und Bemessungsspannung. Steht auf dem Typenschild.")],
    [t("Actual shaft speed", "Aktuelle Wellendrehzahl"), engine.n, "#d9691a", t("What the shaft does right now. It changes with the load.", "Was die Welle gerade macht. Sie ändert sich mit der Last.")],
    [t("Maximum permissible speed", "Höchstzulässige Drehzahl"), max, "#81909a", t("Mechanical limit from rotor strength, bearings and balance. Never derive it from the frequency. Fictional value here.", "Mechanische Grenze durch Rotorfestigkeit, Lager und Wuchtung. Nie aus der Frequenz ableiten. Hier ein fiktiver Wert.")],
  ];
  return (
    <>
      <PageHead title={t("Speed, frequency and number of poles", "Drehzahl, Frequenz und Polzahl")}>{t("The supply frequency and the winding decide how fast the field turns. The load decides how far the rotor lags behind.", "Netzfrequenz und Wicklung bestimmen, wie schnell sich das Feld dreht. Die Last bestimmt, wie weit der Rotor zurückbleibt.")}</PageHead>
      <div className="duo">
        <section className="stack"><h2>{t("Calculator", "Rechner")}</h2>
          <Slider label={t("Frequency", "Frequenz")} unit="Hz" value={f} min={5} max={100} onChange={setF} />
          <div><span className="note">{t("Number of poles", "Polzahl")}</span><br /><Seg label={t("Number of poles in the calculator", "Polzahl im Rechner")} value={p} onChange={setP} options={POLES.map((x) => [x as number, x])} /></div>
          <Formula>n<sub>s</sub> = 120 · {num(f)} / {p} = <strong data-testid="ns">{num(ns)}</strong> {rpm()}</Formula>
          <p className="note">{t("With pole pairs instead of poles", "Mit Polpaaren statt Polen")}: n<sub>s</sub> = 60 · f / {p / 2}</p>
          <div className="row">{[50, 60].map((x) => <button key={x} type="button" className="btn" aria-pressed={f === x} onClick={() => setF(x)}>{x} Hz</button>)}<button type="button" className="btn primary" disabled={f > maxFrequency(engine.machine)} onClick={() => configure({ poles: p, starter: "vfd", f })}>{t("Apply with a converter", "Mit Umrichter anwenden")}</button></div>
          {f > maxFrequency(engine.machine) && <p className="note">{t("Highest frequency for the current motor", "Höchste Frequenz für den aktuellen Motor")}: {maxFrequency(engine.machine)} Hz</p>}
          <table><thead><tr><th>{t("Poles", "Pole")}</th>{f !== 50 && f !== 60 && <th className="n">{num(f)} Hz</th>}<th className="n">50 Hz</th><th className="n">60 Hz</th></tr></thead><tbody>{POLES.map((x) => <tr key={x} style={x === p ? { background: "var(--accentbg)" } : undefined}><td>&nbsp;{x}</td>{f !== 50 && f !== 60 && <td className="n">{num(syncSpeed(f, x))}</td>}<td className="n">{num(syncSpeed(50, x))}</td><td className="n">{num(syncSpeed(60, x))}</td></tr>)}</tbody></table>
        </section>
        <section className="stack"><h2>{t("Field speed over frequency", "Felddrehzahl über der Frequenz")}</h2>
          <div className="well"><ResponsiveContainer width="100%" height={330}><LineChart data={data} margin={{ top: 8, right: 60, bottom: 18, left: 4 }}><CartesianGrid stroke="#d9dedd" />
            <XAxis dataKey="f" type="number" domain={[0, 100]} tick={{ fontSize: 13 }} label={{ value: t("Frequency in Hz", "Frequenz in Hz"), position: "insideBottom", offset: -10, fontSize: 13 }} /><YAxis domain={[0, 6000]} tick={{ fontSize: 13 }} tickFormatter={(v) => num(v)} width={52} />
            {POLES.map((x, i) => <Line key={x} dataKey={"p" + x} stroke={C[i]} strokeWidth={x === p ? 3.4 : 1.6} dot={false} isAnimationActive={false} label={({ index, x: px, y }: { index?: number; x?: number | string; y?: number | string }) => index === 10 ? <text x={+px! + 6} y={+y! + [4, 4, 4, 1, 4, 13][i]} fontSize={13} fill={C[i]}>{x} {t("poles", "Pole")}</text> : <g />} />)}
            <ReferenceDot x={f} y={ns} r={7} fill={C[POLES.indexOf(p as 2)]} stroke="#fff" strokeWidth={2} /></LineChart></ResponsiveContainer></div>
        </section>
      </div>
      <section className="stack sec" style={{ marginTop: 24 }}><h2>{t("Four speeds that are often mixed up", "Vier Drehzahlen, die oft verwechselt werden")}</h2><p className="note">{t("Live values of the motor in this simulator", "Aktuelle Werte des Motors in diesem Simulator")} ({engine.cfg.poles} {t("poles", "Pole")}, {num(engine.f)} Hz).</p>
        <div className="stack">{bars.map(([n, v, c, d]) => <div key={n}><div className="row" style={{ justifyContent: "space-between" }}><strong>{n}</strong><span style={{ fontFamily: "var(--cond)", fontWeight: 600 }}>{num(v)} {rpm()}</span></div><div className="bar"><i style={{ width: Math.min(100, (v / Math.max(max, engine.ns)) * 100) + "%", background: c }} /></div><span className="note">{d}</span></div>)}</div>
        {engine.ns > max && <p className="warnbox">{t("At this frequency the field turns faster than the rotor is allowed to. The simulator stops the motor before that happens.", "Bei dieser Frequenz dreht das Feld schneller, als der Rotor darf. Der Simulator stoppt den Motor vorher.")}</p>}
      </section>
      <section className="stack sec" style={{ marginTop: 24 }}><h2>{t("Which pole number for my machine?", "Welche Polzahl für meine Maschine?")}</h2>
        <div className="duo"><Slider label={t("Wanted shaft speed", "Gewünschte Wellendrehzahl")} unit={rpm()} value={want} min={300} max={3600} step={10} onChange={setWant} />
          <table><thead><tr><th>{t("Poles", "Pole")}</th><th className="n">{t("Field speed at 50 Hz", "Felddrehzahl bei 50 Hz")}</th><th className="n">{t("Frequency for this speed", "Frequenz für diese Drehzahl")}</th></tr></thead><tbody>{best.map((b) => <tr key={b.poles}><td>{b.poles}</td><td className="n">{num(b.ns)} {rpm()}</td><td className="n">{num(b.fNeeded, 1)} Hz</td></tr>)}</tbody></table></div>
        <p className="note">{adv ? t("Slip is not included: an induction motor needs a slightly higher frequency under load. Fewer poles give more power from the same frame, more poles give more torque and a lower power factor.", "Ohne Schlupf gerechnet: Unter Last braucht ein Asynchronmotor eine etwas höhere Frequenz. Weniger Pole ergeben mehr Leistung aus derselben Baugröße, mehr Pole mehr Drehmoment und einen niedrigeren Leistungsfaktor.") : t("An induction motor runs a few percent slower than the field speed shown.", "Ein Asynchronmotor läuft einige Prozent langsamer als die gezeigte Felddrehzahl.")}</p></section>
    </>
  );
}
