import { useMemo } from "react";
import { FAULT_INFO } from "../../data/faults";
import { num, rpm, t } from "../../i18n";
import { bearingFrequencies, GEO } from "../../sim/bearing";
import { FAULTS, FaultId } from "../../sim/faults";
import { coolingFactor } from "../../sim/thermal";
import { currentLines, noiseLevel, rms, sampled, spectrum, vibrationLines } from "../../sim/signals";
import { engine, useUI } from "../../store";
import { Chart } from "../Chart";
import { KV, PageHead } from "../kit";
import { LoadControls, StartStop, StatusBox } from "../MotorPanels";
import { activate } from "./Faults";
const FS = 2048, FC = 256, NC = 8192;
export function Monitoring() {
  useUI((s) => s.lang); useUI((s) => s.revision); useUI((s) => s.tick >> 2); const e = engine, m = e.machine, F = e.cfg.fault, fr = e.n / 60;
  const key = [Math.round(e.n * 2), Math.round(e.op.f2 * 50), F, e.on, Math.round(e.op.t / m.tn * 50), e.f].join();
  const d = useMemo(() => {
    const lines = vibrationLines(e), x = sampled(lines, FS, FS, e.n > 30 ? noiseLevel(F) : 0), sp = spectrum(x), cl = currentLines(e), c = cl.length ? spectrum(sampled(cl, FC, NC, 0.002)) : [], top = Math.max(1e-9, ...c), f0 = e.f;
    return { lines, cl, r: rms(x), wave: Array.from({ length: 410 }, (_, i) => ({ t: (i / FS) * 1000, v: x[i] })), sp: Array.from({ length: 501 }, (_, i) => ({ f: i, a: sp[i] })), mc: c.flatMap((a, i) => { const f = (i * FC) / NC; return Math.abs(f - f0) <= 8 ? [{ f, d: Math.max(-90, 20 * Math.log10(a / top)) }] : []; }) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const b = bearingFrequencies(fr), tiles: [string, string, boolean?][] = [
    [t("Motor current", "Motorstrom"), num(e.op.i1, 1) + " A", e.op.i1 > 1.08 * m.rated.i1], [t("Motor voltage", "Motorspannung"), num(e.supply.u) + " V"], [t("Speed", "Drehzahl"), num(e.n) + " " + rpm()], [t("Torque", "Drehmoment"), num(e.op.tShaft) + " N·m"], [t("Winding", "Wicklung"), num(e.thermal.wind) + " °C", e.thermal.wind > 125], [t("Bearing", "Lager"), num(e.thermal.bearing) + " °C", e.thermal.bearing > 90],
    [t("Vibration (RMS)", "Schwingung (Effektivwert)"), num(d.r, 1) + " mm/s"], [t("Efficiency", "Wirkungsgrad"), num(e.efficiency * 100, 1) + " %"], [t("Power factor", "Leistungsfaktor"), num(e.on ? e.op.pf : 0, 2)], [t("Cooling performance", "Kühlleistung"), num(coolingFactor(e.cool, e.n / m.rated.n) * 100) + " %", coolingFactor(e.cool, e.n / m.rated.n) < 0.5 && e.on]];
  const marks = [{ x: fr, label: "1×" }, { x: 2 * fr, label: "2×" }, ...(F === "bearing" || F === "bearingCurrent" ? [{ x: F === "bearing" ? b.bpfo : b.bpfi, label: F === "bearing" ? "BPFO" : "BPFI", color: "#c8281a" }] : [])].filter((q) => q.x > 1);
  return (
    <div className="stack-lg"><PageHead title={t("Condition monitoring", "Zustandsüberwachung")}>{t("A motor tells how it feels through current, temperature and vibration. All signals here are synthetic.", "Ein Motor verrät seinen Zustand über Strom, Temperatur und Schwingung. Alle Signale hier sind synthetisch.")}</PageHead>
      <section className="tiles">{tiles.map(([n, v, bad]) => <div key={n} data-bad={!!bad}><span>{n}</span><strong>{v}</strong></div>)}</section>
      <section className="duo"><div className="stack"><label className="pick"><span className="note">{t("Fault", "Fehler")}</span><select value={F ?? ""} onChange={(x) => activate((x.target.value || null) as FaultId | null)}><option value="">{t("Healthy motor", "Gesunder Motor")}</option>{FAULTS.map((k) => <option key={k} value={k}>{t(...FAULT_INFO[k].name)}</option>)}</select></label><LoadControls /><StartStop /><StatusBox />
        <h3>{t("Characteristic frequencies", "Charakteristische Frequenzen")}</h3><KV rows={[[t("Rotation 1×", "Drehung 1×"), num(fr, 1) + " Hz"], [t("Twice the supply", "Doppelte Speisefrequenz"), num(2 * e.f, 0) + " Hz"], ["BPFO " + t("(outer ring)", "(Außenring)"), num(b.bpfo, 1) + " Hz"], ["BPFI " + t("(inner ring)", "(Innenring)"), num(b.bpfi, 1) + " Hz"], ["BSF " + t("(ball)", "(Kugel)"), num(b.bsf, 1) + " Hz"], ["FTF " + t("(cage)", "(Käfig)"), num(b.ftf, 1) + " Hz"]]} /><p className="note">{t(`Bearing size 6309: ${GEO.z} balls, ball ${GEO.d} mm, pitch circle ${GEO.D} mm.`, `Lagergröße 6309: ${GEO.z} Kugeln, Kugel ${GEO.d} mm, Teilkreis ${GEO.D} mm.`)}</p></div>
        <div className="stack"><h2>{t("Vibration over time", "Schwingung über der Zeit")}</h2><Chart data={d.wave} x="t" xLabel={t("Time in ms", "Zeit in ms")} yLabel="mm/s" yMin={-12} yMax={12} height={190} curves={[{ key: "v", name: t("Vibration velocity (synthetic)", "Schwinggeschwindigkeit (synthetisch)"), color: "#0b6a80", width: 1.4, unit: "mm/s" }]} />
          <h2>{t("The same signal by frequency (FFT)", "Dasselbe Signal nach Frequenz (FFT)")}</h2><Chart data={d.sp} x="f" xLabel={t("Frequency in Hz", "Frequenz in Hz")} yLabel="mm/s" yMax={Math.max(2, Math.ceil(Math.max(...d.lines.map((l) => l.a), 0) * 1.15))} height={230} vlines={marks} curves={[{ key: "a", name: t("Amplitude (synthetic)", "Amplitude (synthetisch)"), color: "#0b6a80", width: 1.6, unit: "mm/s" }]} /></div></section>
      <section className="stack"><h2>{t("Current signature: looking for broken bars", "Stromsignatur: Suche nach gebrochenen Stäben")}</h2>{d.mc.length ? <Chart data={d.mc} x="f" xMin={e.f - 8} xMax={e.f + 8} xLabel={t("Frequency in Hz", "Frequenz in Hz")} yLabel="dB" yMin={-90} yMax={5} height={250} xDigits={1} vlines={[{ x: d.cl[1].f, label: "(1−2s)f", color: "#c8281a" }, { x: d.cl[2].f, label: "(1+2s)f", color: "#c8281a" }]} curves={[{ key: "d", name: t("Stator current, relative to the main peak (synthetic)", "Statorstrom, bezogen auf die Hauptspitze (synthetisch)"), color: "#b98500", width: 1.6, unit: "dB", digits: 0 }]} /> : <p className="note">{t("No current while the motor is off.", "Ohne Strom, solange der Motor aus ist.")}</p>}
        <p>{t("A broken bar disturbs the rotor current. Two small peaks appear beside the supply frequency, at a distance of twice the slip frequency. They grow with load; without load they disappear in the main peak.", "Ein gebrochener Stab stört den Rotorstrom. Neben der Speisefrequenz entstehen zwei kleine Spitzen im Abstand der doppelten Schlupffrequenz. Sie wachsen mit der Last; ohne Last verschwinden sie in der Hauptspitze.")}</p><p className="warnbox">{t("One peak alone proves no fault. Pulsating loads or a gearbox can create similar peaks. Only comparison with earlier measurements, load and other signals gives a reliable picture.", "Eine einzelne Spitze beweist keinen Fehler. Pulsierende Lasten oder ein Getriebe können ähnliche Spitzen erzeugen. Erst der Vergleich mit früheren Messungen, Last und anderen Signalen ergibt ein verlässliches Bild.")}</p></section></div>
  );
}
