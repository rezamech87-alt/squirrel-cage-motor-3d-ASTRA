import { t } from "../../i18n";
import type { MotorType } from "../../sim/machine";
import { configure, engine, useUI } from "../../store";
import { PageHead } from "../kit";
import { go } from "../nav";

export function TypesPage() {
  useUI((s) => s.revision);
  const rows: [string, string, string, string, string, MotorType | null][] = [
    ["A", t("Squirrel-cage induction motor", "Käfigläufer-Asynchronmotor"), t("Bars and rings; currents are induced", "Stäbe und Ringe; Ströme werden induziert"), t("Three-phase, direct or converter", "Drehstrom, direkt oder Umrichter"), t("Slightly below field speed", "Etwas unter Felddrehzahl"), "cage"],
    ["B", t("Slip-ring induction motor", "Schleifringläufer-Asynchronmotor"), t("Three-phase winding with slip rings", "Drehstromwicklung mit Schleifringen"), t("Three-phase, rotor resistor for starting", "Drehstrom, Rotorwiderstand zum Anlauf"), t("Slightly below field speed", "Etwas unter Felddrehzahl"), "slipring"],
    ["C", t("Permanent magnet synchronous motor", "Permanentmagnet-Synchronmotor"), t("Magnets on or in the rotor", "Magnete auf oder im Rotor"), t("Converter", "Umrichter"), t("Exactly field speed", "Genau Felddrehzahl"), null],
    ["D", t("Electrically excited synchronous motor", "Elektrisch erregter Synchronmotor"), t("Field winding fed with direct current", "Erregerwicklung mit Gleichstrom"), t("Three-phase plus excitation", "Drehstrom plus Erregung"), t("Exactly field speed", "Genau Felddrehzahl"), null],
    ["E", t("Synchronous reluctance motor", "Synchron-Reluktanzmotor"), t("Iron with flux barriers, no magnets or bars", "Eisen mit Flusssperren, ohne Magnete und Stäbe"), t("Converter", "Umrichter"), t("Exactly field speed", "Genau Felddrehzahl"), null],
    ["F", t("Brushed DC motor", "Gleichstrommotor mit Bürsten"), t("Winding with commutator", "Wicklung mit Kommutator"), t("Direct current", "Gleichstrom"), t("Follows the voltage", "Folgt der Spannung"), null],
    ["G", t("Single-phase capacitor motor", "Einphasen-Kondensatormotor"), t("Cage", "Käfig"), t("Single-phase with capacitor", "Einphasig mit Kondensator"), t("Below field speed", "Unter Felddrehzahl"), null],
    ["H", t("Permanent magnet servo motor", "Permanentmagnet-Servomotor"), t("Magnets, low inertia", "Magnete, geringe Trägheit"), t("Servo converter with position sensor", "Servoumrichter mit Lagegeber"), t("As commanded", "Nach Vorgabe"), null],
    ["I", t("Brushless DC motor", "Bürstenloser Gleichstrommotor"), t("Magnets", "Magnete"), t("Electronic commutation from DC", "Elektronische Kommutierung aus Gleichstrom"), t("Follows the voltage", "Folgt der Spannung"), null],
    ["J", t("Stepper motor", "Schrittmotor"), t("Toothed rotor, usually with magnet", "Gezahnter Rotor, meist mit Magnet"), t("Pulse driver", "Pulstreiber"), t("Step by step", "Schritt für Schritt"), null],
  ];
  const fam: [string, string, string][] = [
    [t("General-purpose motor", "Universalmotor"), t("Aluminium housing, ribs, shaft fan", "Aluminiumgehäuse, Rippen, Lüfter auf der Welle"), "230 V, 400 V"],
    [t("Cast-iron motor", "Graugussmotor"), t("Stiff housing with ribs, shaft fan", "Steifes Gehäuse mit Rippen, Lüfter auf der Welle"), "400 V, 690 V"],
    [t("Severe-duty motor", "Motor für raue Umgebung"), t("Cast iron, better sealing and corrosion protection", "Grauguss, bessere Abdichtung und Korrosionsschutz"), "400 V, 690 V"],
    [t("Rib-cooled high-voltage motor", "Rippengekühlter Hochspannungsmotor"), t("Ribbed cast-iron housing, form-wound coils", "Verripptes Graugussgehäuse, Formspulen"), "3.3 – 11 kV"],
    [t("Modular large motor", "Modularer Großmotor"), t("Box-shaped welded frame, cooler on top (air-air or air-water)", "Kastenförmiges Schweißgehäuse, Kühler oben (Luft-Luft oder Luft-Wasser)"), "6 – 13.8 kV"],
    [t("Synchronous compressor motor", "Synchronmotor für Verdichter"), t("Many poles, large diameter, separate excitation", "Viele Pole, großer Durchmesser, eigene Erregung"), "6 – 13.8 kV"],
    [t("Motor for hazardous areas", "Motor für explosionsgefährdete Bereiche"), t("Protection concept such as flameproof enclosure or increased safety; needs certification", "Schutzkonzept wie druckfeste Kapselung oder erhöhte Sicherheit; mit Zertifizierung"), t("low and high voltage", "Nieder- und Hochspannung")],
  ];
  const v = (s: string) => t(s, s.replace(/(\d)\.(\d)/g, "$1,$2"));
  return (
    <div className="stack-lg">
      <PageHead title={t("Motor types", "Motorarten")}>{t("Two types can be opened today. The others follow with their own rotors and physics, not as a renamed copy.", "Zwei Arten lassen sich heute öffnen. Die anderen folgen mit eigenem Rotor und eigener Physik, nicht als umbenannte Kopie.")}</PageHead>
      <div style={{ overflowX: "auto" }}><table style={{ minWidth: 820 }}><thead><tr><th /><th>{t("Type", "Art")}</th><th>{t("Rotor", "Rotor")}</th><th>{t("Supply", "Versorgung")}</th><th>{t("Speed", "Drehzahl")}</th><th /></tr></thead><tbody>
        {rows.map(([k, n, r, s, d, id]) => <tr key={k}><td>{k}</td><td><strong>{n}</strong></td><td>{r}</td><td>{s}</td><td>{d}</td><td>{id ? <button type="button" className="btn" onClick={() => { if (engine.cfg.type !== id) configure({ type: id, rExt: id === "slipring" ? 5 : 0 }); go("motor"); }}>{t("Open in 3D", "In 3D öffnen")}</button> : <span className="note">{t("planned", "geplant")}</span>}</td></tr>)}
      </tbody></table></div>
      <section className="stack"><h2>{t("Families by voltage and construction", "Familien nach Spannung und Bauweise")}</h2><p className="note">{t("Overview with representative voltages. The 3D models of these families are planned. Whether a power, voltage and pole number go together depends on the actual series.", "Überblick mit typischen Spannungen. Die 3D-Modelle dieser Familien sind geplant. Ob Leistung, Spannung und Polzahl zusammenpassen, hängt von der tatsächlichen Baureihe ab.")}</p>
        <table><thead><tr><th>{t("Family", "Familie")}</th><th>{t("Construction and cooling", "Bauweise und Kühlung")}</th><th>{t("Typical voltage", "Typische Spannung")}</th></tr></thead><tbody>{fam.map(([a, b, c]) => <tr key={a}><td><strong>{a}</strong></td><td>{b}</td><td>{v(c)}</td></tr>)}</tbody></table></section>
    </div>
  );
}
