import { kw, num, rpm, t } from "../i18n";
import type { Status } from "../sim/engine";
import { engine, focusPart, ui, useUI } from "../store";
import { go } from "./nav";

export const STATUS: Record<Status, [string, string]> = {
  off: ["Off", "Aus"], coasting: ["Coasting down", "Läuft aus"], starting: ["Speeding up", "Läuft hoch"], running: ["Running", "In Betrieb"], overload: ["Overload", "Überlast"],
  stalled: ["Stalled", "Gekippt"], held: ["Rotor held", "Rotor blockiert"], generating: ["Generating", "Generatorbetrieb"], tripped: ["Overspeed stop", "Überdrehzahl-Stopp"],
};
export const TONE: Record<Status, string> = { off: "#81909a", coasting: "#81909a", starting: "#e8a500", running: "#35b56b", overload: "#ef8a2a", stalled: "#ef4b3a", held: "#ef4b3a", generating: "#4f9bf0", tripped: "#ef4b3a" };

/** Energy path from the supply to the load. A click shows the matching part. */
export function Chain() {
  useUI((s) => s.tick); useUI((s) => s.revision); useUI((s) => s.lang);
  const e = engine, o = e.op, p = e.power, sup = e.supply, slip = e.cfg.type === "slipring", bars = slip ? "rotorWinding" : "rotorBars";
  const show = (id: string) => () => { if (ui().page !== "motor") go("motor"); focusPart(id); };
  const loss = (w: number) => (w > 0.5 ? t("Heat", "Wärme") + " " + kw(w) : "");
  const cells: [string, string, string, string, string][] = [
    [t("Electrical supply", "Elektrisches Netz"), num(sup.u) + " V · " + num(sup.f, sup.f % 1 ? 1 : 0) + " Hz", p.in < 0 ? kw(-p.in) + " " + t("fed back", "zurückgespeist") : kw(p.in) + " " + t("taken", "aufgenommen"), "", "cableEntries"],
    [t("Direct connection", "Direkte Verbindung"), num(o.i1, 1) + " A", e.on ? num(o.i1 / e.machine.rated.i1, 1) + " × " + t("rated current", "Bemessungsstrom") : t("switched off", "ausgeschaltet"), "", "terminals"],
    [t("Stator field", "Statorfeld"), num(o.ns) + " " + rpm(), t("flux", "Fluss") + " " + num(o.flux * 100) + " %", loss(p.cu1 + p.fe), "windings"],
    [t("Rotor torque", "Rotordrehmoment"), num(o.t) + " N·m", t("slip", "Schlupf") + " " + (e.on ? num(o.s * 100, 1) + " %" : "–"), loss(p.cu2) + (p.ext > 0.5 ? " + " + kw(p.ext) + " " + t("outside", "außen") : ""), bars],
    [t("Shaft", "Welle"), num(e.n) + " " + rpm(), kw(p.mech - p.fw), loss(p.fw), "shaft"],
    [t("Load", "Last"), num(e.tLoad) + " N·m", kw(p.load) + (Math.abs(p.accel) > 40 ? ", " + kw(p.accel) + " " + t("to speed", "für Drehzahl") : ""), "", "key"],
  ];
  return <section className="chain on-dark" aria-label={t("Energy path", "Energieweg")}>{cells.map(([cap, big, sub, l, id]) => <button type="button" key={cap} onClick={show(id)} title={sub}><span className="cap">{cap}</span><span className="big">{big}</span><span className="sub">{sub}</span><span className="loss">{l}</span></button>)}</section>;
}
