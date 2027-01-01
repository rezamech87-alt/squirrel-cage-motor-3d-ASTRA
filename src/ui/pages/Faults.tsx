import { useDeferredValue, useMemo, useState } from "react";
import { FAULT_INFO } from "../../data/faults";
import { num, rpm, t, tx } from "../../i18n";
import { TRIP } from "../../sim/alarms";
import { FAULTS, FaultId } from "../../sim/faults";
import { Effect, NEEDS, compareFault } from "../../sim/signals";
import { engine, focusPart, run, set, setVariant, setView, useUI } from "../../store";
import { StartStop, StatusBox } from "../MotorPanels";
import { go } from "../nav";
/** Sets up a motor on which the fault can happen, shows the affected part and switches the fault on. */
export function activate(id: FaultId | null) {
  if (!id) { run((e) => { e.configure({ fault: null }); e.reset(); e.start(); e.settle(); }); setView("transparent"); set({ selected: null }); return; }
  const n = NEEDS[id]; if (n?.variant) setVariant(n.variant); else if (id === "blockedFan" && engine.cfg.cooling !== "IC411") setVariant("A");
  if (id === "encoder") { if (engine.cfg.cooling !== "IC411") setVariant("A"); set((s) => ({ options: { ...s.options, encoder: true } })); }
  run((e) => { e.configure({ fault: null, ...(n?.variant || id === "blockedFan" ? {} : n?.cfg) }); if (!e.on) { e.reset(); e.start(); e.settle(); } e.configure({ fault: id }); });
  setView("transparent"); focusPart(FAULT_INFO[id].part);
}
const arrow = (d: number, eps: number) => (d > eps ? "↑" : d < -eps ? "↓" : "→");
function Trends({ id }: { id: FaultId }) {
  const rev = useDeferredValue(useUI((s) => s.revision)), c = engine.cfg, r = useMemo(() => compareFault({ ...c, ...NEEDS[id]?.cfg, fault: null }, id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rev, id]), a = r.before, b = r.now;
  const rows: [string, (e: Effect) => string, number, number][] = [[t("Current", "Strom"), (e) => num(e.i, 2) + " × In", b.i - a.i, 0.03], [t("Torque", "Drehmoment"), (e) => num(e.t, 2) + " × Tn", b.t - a.t, 0.03], [t("Speed", "Drehzahl"), (e) => num(e.n) + " " + rpm(), (b.n - a.n) / a.n, 0.002], [t("Winding temperature", "Wicklungstemperatur"), (e) => num(e.w) + " °C", b.w - a.w, 2], [t("Bearing temperature", "Lagertemperatur"), (e) => num(e.b) + " °C", b.b - a.b, 2], [t("Vibration (RMS)", "Schwingung (Effektivwert)"), (e) => num(e.v, 1) + " mm/s", b.v - a.v, 0.15]];
  return <><table className="dense"><thead><tr><th /><th className="n">{t("Healthy", "Gesund")}</th><th className="n">{t("With fault", "Mit Fehler")}</th><th className="n">{t("Trend", "Trend")}</th></tr></thead><tbody>{rows.map(([n, f, d, e]) => <tr key={n}><th scope="row">{n}</th><td className="n">{f(a)}</td><td className="n">{f(b)}</td><td className="n" style={{ fontSize: 18, color: arrow(d, e) === "→" ? undefined : "#c8281a" }}>{arrow(d, e)}</td></tr>)}</tbody></table>
    {b.trip && <p className="statusbox" data-tone="bad">{tx(TRIP[b.trip as keyof typeof TRIP])}. {t("The values are from the moment before.", "Die Werte stammen aus dem Moment davor.")}</p>}<p className="note">{t("Calculated by the simulator with the present load, after several hours or until the stop. Vibration is synthetic.", "Vom Simulator mit der aktuellen Last berechnet, nach mehreren Stunden oder bis zum Stopp. Schwingungen sind synthetisch.")}</p></>;
}
export function Faults() {
  useUI((s) => s.revision); useUI((s) => s.lang); const [sel, setSel] = useState<FaultId>(engine.cfg.fault ?? "overload"), F = FAULT_INFO[sel], on = engine.cfg.fault === sel, rows: [string, [string, string]][] = [[t("Possible cause", "Mögliche Ursache"), F.cause], [t("What you notice", "Was man bemerkt"), F.see], [t("Protection, in principle", "Schutz, im Prinzip"), F.react], [t("What to look at", "Worauf man achtet"), F.look]];
  return (
    <><h1>{t("Faults", "Fehler")}</h1><p>{t("Choose a fault, switch it on and watch what the motor does.", "Einen Fehler wählen, einschalten und beobachten, was der Motor macht.")}</p>
      <label className="pick"><span className="note">{t("Fault", "Fehler")}</span><select value={sel} onChange={(e) => { const id = e.target.value as FaultId; setSel(id); if (engine.cfg.fault) activate(id); }}>{FAULTS.map((k, i) => <option key={k} value={k}>{i + 1}. {t(...FAULT_INFO[k].name)}</option>)}</select></label>
      <div className="row"><button type="button" className="btn primary" disabled={on} onClick={() => activate(sel)}>{t("Switch the fault on", "Fehler einschalten")}</button><button type="button" className="btn" disabled={!engine.cfg.fault} onClick={() => activate(null)}>{t("Back to a healthy motor", "Zurück zum gesunden Motor")}</button><button type="button" className="btn" onClick={() => go("monitoring")}>{t("See the measurements", "Messwerte ansehen")}</button></div>
      <StatusBox /><StartStop />
      <section className="stack sec"><h2>{t(...F.name)}</h2><Trends id={sel} /><table><tbody>{rows.map(([n, x]) => <tr key={n}><th scope="row" style={{ width: "34%" }}>{n}</th><td>{t(...x)}</td></tr>)}</tbody></table>
        {NEEDS[sel]?.variant && <p className="note">{t("This fault needs another motor type. It is loaded automatically.", "Dieser Fehler braucht eine andere Motorart. Sie wird automatisch geladen.")}</p>}</section>
      <p className="warnbox">{t("Fictional scenarios for learning, no diagnosis and no repair instruction. Work on real machines only when they are safely isolated, by qualified people.", "Fiktive Szenarien zum Lernen, keine Diagnose und keine Reparaturanleitung. Arbeiten an echten Maschinen nur im sicher getrennten Zustand durch Fachkräfte.")}</p></>
  );
}
