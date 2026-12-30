import { kw, num, rpm, t, tx } from "../i18n";
import type { Status } from "../sim/engine";
import { engine, focusPart, ui, useUI } from "../store";
import { STARTERS } from "./MotorPanels";
import { go } from "./nav";

const stage = (s: string, on: boolean) => { const n = ({ star: t("star", "Stern"), delta: t("delta", "Dreieck"), ramp: t("ramp", "Rampe"), bypass: "Bypass" } as Record<string, string>)[s]; return on && n ? ": " + n : ""; };

export const STATUS: Record<Status, [string, string]> = {
  off: ["Off", "Aus"], coasting: ["Coasting down", "Läuft aus"], starting: ["Speeding up", "Läuft hoch"], running: ["Running", "In Betrieb"], overload: ["Overload", "Überlast"],
  stalled: ["Stalled", "Gekippt"], held: ["Rotor held", "Rotor blockiert"], generating: ["Generating", "Generatorbetrieb"], tripped: ["Switched off by a limit", "Durch Grenzwert abgeschaltet"],
};
export const TONE: Record<Status, string> = { off: "#81909a", coasting: "#81909a", starting: "#e8a500", running: "#35b56b", overload: "#ef8a2a", stalled: "#ef4b3a", held: "#ef4b3a", generating: "#4f9bf0", tripped: "#ef4b3a" };

/** Energy path from the supply to the load. A click shows the matching part. */
export function Chain() {
  useUI((s) => s.tick); useUI((s) => s.revision); useUI((s) => s.lang);
  const e = engine, o = e.op, p = e.power, sup = e.supply;
  const show = (id: string) => () => { if (ui().page !== "motor") go("motor"); focusPart(id); };
  const loss = (w: number) => (w > 0.5 ? t("Heat", "Wärme") + " " + kw(w) : "");
  const cells: [string, string, string, string, string][] = [
    [t("Electrical supply", "Elektrisches Netz"), num(e.on ? e.machine.un : 0) + " V · " + num(e.cfg.mains) + " Hz", p.in < 0 ? kw(-p.in) + " " + t("fed back", "zurückgespeist") : kw(p.in) + " " + t("taken", "aufgenommen"), "", "cableEntries"],
    [tx(STARTERS[e.cfg.starter]) + stage(e.stage, e.on), num(e.iLine, 1) + " A", e.on ? num(e.iLine / e.machine.rated.i1, 1) + " × " + t("rated current", "Bemessungsstrom") : t("switched off", "ausgeschaltet"), "", "terminals"],
    [t("Stator field", "Statorfeld"), num(o.ns) + " " + rpm(), num(sup.u) + " V · " + num(sup.f, 1) + " Hz", loss(p.cu1 + p.fe), "windings"],
    [t("Rotor torque", "Rotordrehmoment"), num(o.t) + " N·m", t("slip", "Schlupf") + " " + (e.on ? num(o.s * 100, 1) + " %" : "–"), loss(p.cu2), "rotorBars"],
    [t("Shaft", "Welle"), num(e.n) + " " + rpm(), kw(p.mech - p.fw - p.add), loss(p.fw + p.add), "shaft"],
    [t("Load", "Last"), num(e.tLoad) + " N·m", kw(p.load) + (Math.abs(p.accel) > 40 ? ", " + kw(p.accel) + " " + t("to speed", "für Drehzahl") : ""), "", "key"],
    [t("Temperature", "Temperatur"), num(e.thermal.wind) + " °C", t("bearing", "Lager") + " " + num(e.thermal.bearing) + " °C", "", "tempSensors"],
  ];
  return <section className="chain on-dark" aria-label={t("Energy path", "Energieweg")}>{cells.map(([cap, big, sub, l, id]) => <button type="button" key={cap} onClick={show(id)} title={sub}><span className="cap">{cap}</span><span className="big">{big}</span><span className="sub">{sub}</span><span className="loss">{l}</span></button>)}</section>;
}
