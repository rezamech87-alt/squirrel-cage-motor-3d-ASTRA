import { t, useLang } from "../../i18n";
import { PageHead } from "../kit";
export function About() {
  useLang();
  const limits: [string, string][] = [
    ["All ratings are fictional training values for one frame size. They describe no product.", "Alle Daten sind fiktive Schulungswerte für eine Baugröße. Sie beschreiben kein Produkt."],
    ["Currents and torque come from the steady-state equivalent circuit at every moment. The short electrical transients right after switching are not included.", "Ströme und Drehmoment stammen in jedem Moment aus dem stationären Ersatzschaltbild. Die kurzen elektrischen Ausgleichsvorgänge direkt nach dem Schalten fehlen."],
    ["Saturation, temperature and grid voltage drop are not calculated yet.", "Sättigung, Temperatur und Spannungseinbruch des Netzes werden noch nicht berechnet."],
    ["The motor has no protection model. A real motor would be switched off long before some of the states you can hold here.", "Der Motor hat kein Schutzmodell. Ein echter Motor würde lange vor manchen Zuständen abgeschaltet, die du hier halten kannst."],
    ["The field picture shows the main wave in smooth iron. It is not a finite element result.", "Das Feldbild zeigt die Grundwelle in glattem Eisen. Es ist kein Finite-Elemente-Ergebnis."],
    ["The 3D motor is an original design with typical proportions. The air gap and some thin layers are drawn thicker than they are.", "Der 3D-Motor ist ein eigener Entwurf mit typischen Proportionen. Luftspalt und einige dünne Schichten sind dicker gezeichnet als in Wirklichkeit."],
  ];
  return (
    <div className="stack-lg">
      <PageHead title={t("About this academy", "Über diese Academy")}>{t("An independent learning tool about electric motors, developed by Reza Mardani.", "Ein unabhängiges Lernwerkzeug über Elektromotoren, entwickelt von Reza Mardani.")}</PageHead>
      <section className="stack"><h2>{t("What is calculated, and what is simplified", "Was berechnet wird und was vereinfacht ist")}</h2><ul className="list">{limits.map(([en, de]) => <li key={en}>{t(en, de)}</li>)}</ul></section>
      <section className="stack"><h2>{t("What comes next", "Was als Nächstes kommt")}</h2><p>{t("Stage two adds synchronous motors, motor starters, frequency converters and heating. Stage three adds the smaller motor types, high-voltage families and motor selection.", "Stufe zwei ergänzt Synchronmotoren, Motorstarter, Frequenzumrichter und Erwärmung. Stufe drei ergänzt die kleineren Motorarten, Hochspannungsfamilien und die Motorauswahl.")}</p></section>
      <p className="warnbox">{t("Do not use this simulator to design, select, wire, start or protect real motors. Work on electrical equipment belongs to qualified people. There is no connection to any motor manufacturer.", "Diesen Simulator nicht verwenden, um echte Motoren auszulegen, auszuwählen, anzuschließen, zu starten oder zu schützen. Arbeiten an elektrischen Anlagen gehören in die Hände von Fachkräften. Es besteht keine Verbindung zu einem Motorenhersteller.")}</p>
    </div>
  );
}
