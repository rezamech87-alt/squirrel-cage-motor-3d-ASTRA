import { t, useLang } from "../../i18n";
import { useRef, useState } from "react";
import { SCHEMA, exportState, importState } from "../../sim/interface";
import { engine, setVariant, useUI } from "../../store";
import { download, pickText } from "../files";
import { PageHead } from "../kit";
function Exchange() {
  const v = useUI((s) => s.variant), file = useRef<HTMLInputElement>(null), [msg, setMsg] = useState("");
  return <section className="stack"><h2>{t("Exchange with other simulators", "Austausch mit anderen Simulatoren")}</h2><p>{t("Saves the present operating state as JSON: power, speed, torque, voltage, current, frequency, efficiency, temperature, inertia, condition and fault. Gearbox, coupling, pump or conveyor simulators can read it later.", "Speichert den aktuellen Betriebszustand als JSON: Leistung, Drehzahl, Drehmoment, Spannung, Strom, Frequenz, Wirkungsgrad, Temperatur, Trägheit, Zustand und Fehler. Simulatoren für Getriebe, Kupplung, Pumpe oder Förderband können ihn später lesen.")}</p><div className="row"><button type="button" className="btn" onClick={() => download("motor-state.json", JSON.stringify(exportState(engine, v), null, 2), "application/json")}>{t("Save state", "Zustand speichern")}</button><button type="button" className="btn" onClick={() => file.current?.click()}>{t("Load state", "Zustand laden")}</button><input ref={file} type="file" accept=".json,application/json" hidden aria-label={t("Load state", "Zustand laden")} onChange={(e) => { pickText(e.target.files?.[0], (s) => { const r = importState(s); if (r.ok) { const { variant, ...c } = r.setup; setVariant(variant, c); setMsg(t("State loaded.", "Zustand geladen.")); } else setMsg(t("File refused, nothing was changed. Problem: ", "Datei abgelehnt, nichts wurde geändert. Problem: ") + r.error); }); e.target.value = ""; }} /></div>{msg && <p role="status">{msg}</p>}<p className="note">{t("Format", "Format")}: {SCHEMA}</p></section>;
}
export function About() {
  useLang();
  const limits: [string, string][] = [
    ["The calculation is fitted to four published motors from 15 kW to 5 MW. Values between them are training values and describe no product.", "Die Rechnung ist an vier veröffentlichte Motoren von 15 kW bis 5 MW angepasst. Werte dazwischen sind Schulungswerte und beschreiben kein Produkt."],
    ["Currents and torque come from the steady-state equivalent circuit at every moment. The short electrical transients right after switching are not included.", "Ströme und Drehmoment stammen in jedem Moment aus dem stationären Ersatzschaltbild. Die kurzen elektrischen Ausgleichsvorgänge direkt nach dem Schalten fehlen."],
    ["Saturation, the effect of temperature on resistance and the voltage drop of the grid are not calculated.", "Sättigung, der Einfluss der Temperatur auf den Widerstand und der Spannungseinbruch des Netzes werden nicht berechnet."],
    ["Protection is shown as a principle. The limits in the simulator are teaching values, not relay settings.", "Schutz wird als Prinzip gezeigt. Die Grenzwerte im Simulator sind Lernwerte, keine Relaiseinstellungen."],
    ["Heating uses two bodies, winding and frame, with a chosen rated temperature rise of 75 K. Local hot spots are not resolved.", "Die Erwärmung rechnet mit zwei Körpern, Wicklung und Gehäuse, und einer gewählten Bemessungserwärmung von 75 K. Örtliche Heißpunkte werden nicht aufgelöst."],
    ["Vibration and current spectra, test results and vendor offers are synthetic or fictional.", "Schwingungs- und Stromspektren, Prüfergebnisse und Angebote sind synthetisch oder fiktiv."],
    ["All seven motor types share one 3D size. Power and voltage change the calculation, not the drawn dimensions.", "Alle sieben Motorarten haben im 3D-Bild eine Größe. Leistung und Spannung ändern die Rechnung, nicht die gezeichneten Maße."],
    ["The field picture shows the main wave in smooth iron. It is not a finite element result.", "Das Feldbild zeigt die Grundwelle in glattem Eisen. Es ist kein Finite-Elemente-Ergebnis."],
    ["The 3D motor is an original design with typical proportions. Foot holes, shaft end, bearings and the 0.5 mm air gap follow frame size 160L. Some thin insulation layers are drawn thicker than they are.", "Der 3D-Motor ist ein eigener Entwurf mit typischen Proportionen. Fußlöcher, Wellenende, Lager und der Luftspalt von 0,5 mm folgen der Baugröße 160L. Einige dünne Isolierschichten sind dicker gezeichnet als in Wirklichkeit."],
  ];
  return (
    <div className="stack-lg">
      <PageHead title={t("About this simulator", "Über diesen Simulator")}>{t("An independent learning tool about squirrel-cage induction motors. Developed by Reza Mardani.", "Ein unabhängiges Lernwerkzeug über Käfigläufer-Asynchronmotoren. Entwickelt von Reza Mardani.")}</PageHead>
      <section className="stack"><h2>{t("What is calculated, and what is simplified", "Was berechnet wird und was vereinfacht ist")}</h2><ul className="list">{limits.map(([en, de]) => <li key={en}>{t(en, de)}</li>)}</ul></section>
      <Exchange />
      <p className="warnbox">{t("Do not use this simulator to design, select, wire, start or protect real motors. Work on electrical equipment belongs to qualified people. There is no connection to any motor manufacturer.", "Diesen Simulator nicht verwenden, um echte Motoren auszulegen, auszuwählen, anzuschließen, zu starten oder zu schützen. Arbeiten an elektrischen Anlagen gehören in die Hände von Fachkräften. Es besteht keine Verbindung zu einem Motorenhersteller.")}</p>
    </div>
  );
}
