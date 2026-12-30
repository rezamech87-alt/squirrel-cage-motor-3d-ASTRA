import { useMemo, useState } from "react";
import { t, tx, num, rpm } from "../i18n";
import { alarms } from "../sim/alarms";
import { curve } from "../sim/machine";
import { Sample, engine, trend, useUI } from "../store";

const S: [keyof Sample, string, string, string, number][] = [["I", "Line current", "Netzstrom", "#c98f00", 7], ["n", "Speed", "Drehzahl", "#0b6a80", 1.25], ["T", "Torque", "Drehmoment", "#d9691a", 3], ["U", "Motor voltage", "Motorspannung", "#7b5cc4", 1.25], ["P", "Input power", "Aufnahmeleistung", "#2b9a5b", 6], ["s", "Slip", "Schlupf", "#51606a", 100], ["W", "Winding temperature", "Wicklungstemperatur", "#c8281a", 170]];
const text = (k: keyof Sample, v: number) => (k === "W" ? num(v) + " °C" : k === "s" ? num(v, 1) + " %" : num(v * 100) + " %");
/** Graph strip under the motor: torque-speed curve with the live point, time trends and alarms. */
export function Live() {
  useUI((s) => s.tick); const rev = useUI((s) => s.revision), e = engine, m = e.machine, sup = e.curveSupply, key = `${sup.u.toFixed(0)}|${sup.f.toFixed(1)}`, ns = (120 * sup.f) / m.poles;
  const [on, setOn] = useState<(keyof Sample)[]>(["I", "n", "W"]), list = alarms(e);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { T, L } = useMemo(() => { const c = curve(m, sup, 0, 1, 70), p = (f: (o: (typeof c)[0]) => number) => c.map((o, i) => `${i ? "L" : "M"}${((o.n / ns) * 300).toFixed(1)},${(118 - Math.max(-0.1, Math.min(3.4, f(o))) * 32).toFixed(1)}`).join(""); return { T: p((o) => o.t / m.tn), L: p((o) => e.loadTorque(o.n) / m.tn) }; }, [key, rev]);
  const t0 = trend[0]?.t ?? 0, t1 = Math.max(trend.at(-1)?.t ?? 1, t0 + 5), x = (a: number) => ((a - t0) / (t1 - t0)) * 600;
  return (
    <section className="live" aria-label={t("Live graphs", "Live-Grafiken")}>
      <div><h2>{t("Torque and load over speed", "Drehmoment und Last über Drehzahl")}</h2>
        <svg viewBox="-4 0 308 128" width="100%" height="132" preserveAspectRatio="none" role="img" aria-label={t("Torque curve with operating point", "Drehmomentkurve mit Betriebspunkt")}><line x1={0} x2={300} y1={118} y2={118} stroke="var(--line)" /><line x1={0} x2={300} y1={86} y2={86} stroke="var(--line2)" /><path d={L} fill="none" stroke="#51606a" strokeDasharray="6 4" strokeWidth={1.6} vectorEffect="non-scaling-stroke" /><path d={T} fill="none" stroke="#d9691a" strokeWidth={2.4} vectorEffect="non-scaling-stroke" />{e.on && <ellipse cx={Math.min(303, (e.n / ns) * 300)} cy={118 - Math.max(-0.1, Math.min(3.4, e.op.t / m.tn)) * 32} rx={3.6} ry={4.6} fill="#d9691a" stroke="#fff" />}</svg></div>
      <div><div className="row" style={{ gap: 4 }}>{S.map(([k, en, de, c]) => <button key={k} type="button" className="chip" aria-pressed={on.includes(k)} onClick={() => setOn(on.includes(k) ? on.filter((q) => q !== k) : [...on, k])}><i style={{ background: c }} />{t(en, de)} {on.includes(k) && trend.length ? text(k, trend.at(-1)![k]) : ""}</button>)}</div>
        <svg viewBox="0 0 600 100" width="100%" height="92" preserveAspectRatio="none" role="img" aria-label={t("Values over the last seconds", "Werte der letzten Sekunden")}><line x1={0} x2={600} y1={99} y2={99} stroke="var(--line)" />{S.filter(([k]) => on.includes(k)).map(([k, , , c, max]) => <path key={k} d={trend.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${(98 - Math.max(0, Math.min(1, p[k] / max)) * 94).toFixed(1)}`).join("")} fill="none" stroke={c} strokeWidth={2} vectorEffect="non-scaling-stroke" />)}</svg></div>
      <div className="alarms"><h2>{t("Alarms", "Alarme")}</h2>{list.length ? list.map((a) => <p key={a.text.en} className="alarm" data-level={a.level}>{tx(a.text)}</p>) : <p className="note">{t("No alarm. The motor runs within its limits.", "Kein Alarm. Der Motor läuft in seinen Grenzen.")}</p>}<p className="note" style={{ marginTop: 6 }}>{num(e.n)} {rpm()}</p></div>
    </section>
  );
}
