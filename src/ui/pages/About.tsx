import { t, useLang } from "../../i18n";
import { PageHead } from "../kit";
export function About() {
  useLang();
  const limits: [string, string][] = [
    ["All ratings are fictional training values. They describe no product.", "Alle Daten sind fiktive Schulungswerte. Sie beschreiben kein Produkt."],
    ["Currents and torque come from the steady-state equivalent circuit at every moment. The short electrical transients right after switching are not included.", "Ströme und Drehmoment stammen in jedem Moment aus dem stationären Ersatzschaltbild. Die kurzen elektrischen Ausgleichsvorgänge direkt nach dem Schalten fehlen."],
    ["Saturation, the effect of temperature on resistance and the voltage drop of the grid are not calculated.", "Sättigung, der Einfluss der Temperatur auf den Widerstand und der Spannungseinbruch des Netzes werden nicht berechnet."],
    ["Protection is shown as a principle. The limits in the simulator are teaching values, not relay settings.", "Schutz wird als Prinzip gezeigt. Die Grenzwerte im Simulator sind Lernwerte, keine Relaiseinstellungen."],
    ["Heating uses two bodies, winding and frame, with a chosen rated temperature rise of 75 K. Local hot spots are not resolved.", "Die Erwärmung rechnet mit zwei Körpern, Wicklung und Gehäuse, und einer gewählten Bemessungserwärmung von 75 K. Örtliche Heißpunkte werden nicht aufgelöst."],
    ["Vibration and current spectra, test results and vendor offers are synthetic or fictional.", "Schwingungs- und Stromspektren, Prüfergebnisse und Angebote sind synthetisch oder fiktiv."],
    ["All seven motor types share one 3D size. Power and voltage change the calculation, not the drawn dimensions.", "Alle sieben Motorarten haben im 3D-Bild eine Größe. Leistung und Spannung ändern die Rechnung, nicht die gezeichneten Maße."],
    ["The field picture shows the main wave in smooth iron. It is not a finite element result.", "Das Feldbild zeigt die Grundwelle in glattem Eisen. Es ist kein Finite-Elemente-Ergebnis."],
    ["The 3D motor is an original design with typical proportions. The air gap and some thin layers are drawn thicker than they are.", "Der 3D-Motor ist ein eigener Entwurf mit typischen Proportionen. Luftspalt und einige dünne Schichten sind dicker gezeichnet als in Wirklichkeit."],
  ];
  return (
    <div className="stack-lg">
      <PageHead title={t("About this simulator", "Über diesen Simulator")}>{t("An independent learning tool about squirrel-cage induction motors. Developed by Reza Mardani.", "Ein unabhängiges Lernwerkzeug über Käfigläufer-Asynchronmotoren. Entwickelt von Reza Mardani.")}</PageHead>
      <section className="stack"><h2>{t("What is calculated, and what is simplified", "Was berechnet wird und was vereinfacht ist")}</h2><ul className="list">{limits.map(([en, de]) => <li key={en}>{t(en, de)}</li>)}</ul></section>
      <p className="warnbox">{t("Do not use this simulator to design, select, wire, start or protect real motors. Work on electrical equipment belongs to qualified people. There is no connection to any motor manufacturer.", "Diesen Simulator nicht verwenden, um echte Motoren auszulegen, auszuwählen, anzuschließen, zu starten oder zu schützen. Arbeiten an elektrischen Anlagen gehören in die Hände von Fachkräften. Es besteht keine Verbindung zu einem Motorenhersteller.")}</p>
    </div>
  );
}
