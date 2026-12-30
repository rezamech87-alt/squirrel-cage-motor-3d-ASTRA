import { useMemo, useState } from "react";
import { VARIANTS, VariantId } from "../../data/variants";
import { num, t, tx } from "../../i18n";
import { atLoad } from "../../sim/machine";
import { Cooling as Cool, coolingFactor } from "../../sim/thermal";
import { configure, engine, set, setVariant, setView, useUI } from "../../store";
import { Chart } from "../Chart";
import { Check, Formula, KV, Slider } from "../kit";
import { LoadControls, StartStop, StarterPicker, SupplyControls } from "../MotorPanels";

const IC: Record<Cool, { v: VariantId; en: [string, string, string]; de: [string, string, string] }> = {
  IC411: { v: "A", en: ["The fan sits on the motor shaft and blows outside air along the ribs.", "None separate: heat reaches the frame directly.", "Fan slows down with the motor. Good at grid speed, weak at low converter speed."], de: ["Der Lüfter sitzt auf der Motorwelle und bläst Außenluft an den Rippen entlang.", "Kein eigener: Die Wärme gelangt direkt ins Gehäuse.", "Der Lüfter wird mit dem Motor langsamer. Gut bei Netzdrehzahl, schwach bei kleiner Umrichterdrehzahl."] },
  IC416: { v: "B", en: ["A separate fan motor blows outside air along the ribs at constant speed.", "None separate: heat reaches the frame directly.", "Full cooling at every speed, but the fan needs its own supply and monitoring."], de: ["Ein eigener Lüftermotor bläst mit konstanter Drehzahl Außenluft an den Rippen entlang.", "Kein eigener: Die Wärme gelangt direkt ins Gehäuse.", "Volle Kühlung bei jeder Drehzahl. Der Lüfter braucht aber eine eigene Versorgung und Überwachung."] },
  IC01: { v: "F", en: ["Room air flows through the inside of the motor and out again.", "The same air: inner and outer circuit are one.", "Very effective and light. Dust and moisture get inside, so it needs a clean room."], de: ["Raumluft strömt durch das Motorinnere und wieder hinaus.", "Dieselbe Luft: Innerer und äußerer Kreislauf sind eins.", "Sehr wirksam und leicht. Staub und Feuchte gelangen hinein, daher nur für saubere Räume."] },
  IC611: { v: "D", en: ["The shaft fan pushes outside air through the cooler tubes.", "Clean air circulates around the tubes and through the winding.", "Large closed motors without water. Tubes must stay clean."], de: ["Der Wellenlüfter drückt Außenluft durch die Kühlerrohre.", "Saubere Luft kreist um die Rohre und durch die Wicklung.", "Große geschlossene Motoren ohne Wasser. Die Rohre müssen sauber bleiben."] },
  IC81W: { v: "E", en: ["Water flows through the cooler tubes.", "Clean air circulates around the tubes and through the winding.", "Compact and quiet, does not heat the room. Needs reliable water and leak monitoring."], de: ["Wasser fließt durch die Kühlerrohre.", "Saubere Luft kreist um die Rohre und durch die Wicklung.", "Kompakt und leise, heizt den Raum nicht auf. Braucht zuverlässiges Wasser und Lecküberwachung."] },
};
export function Cooling() {
  useUI((s) => s.tick >> 1); const rev = useUI((s) => s.revision), v = useUI((s) => s.variant), adv = useUI((s) => s.level === "advanced"), c = engine.cfg, m = engine.machine, T = engine.thermal, X = IC[c.cooling], l = t("en", "de") as "en" | "de", [level, setLevel] = useState(100);
  const data = useMemo(() => Array.from({ length: 46 }, (_, i) => { const f = 5 + i, o = atLoad(m, level / 100, { u: m.un * Math.min(1, f / 50 + 0.02 * (1 - f / 50)), f }), at = (cooling: Cool) => T.steady(m, o, { ...engine.cool, cooling }, f / 50).wind; return { f, own: at("IC411"), sep: at("IC416") }; }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rev, level]);
  const now = T.steady(m, engine.op, engine.cool, engine.n / m.rated.n), F = c.fault;
  return (
    <>
      <h1>{t("Cooling and heat", "Kühlung und Wärme")}</h1>
      <p>{t("Every loss in the motor becomes heat. The cooling decides how warm the winding gets, and so how much torque the motor can give for long.", "Jeder Verlust im Motor wird zu Wärme. Die Kühlung bestimmt, wie warm die Wicklung wird und damit, wie viel Drehmoment der Motor dauerhaft liefern kann.")}</p>
      <div className="row">{(Object.keys(IC) as Cool[]).map((k) => <button key={k} type="button" className="btn" aria-pressed={c.cooling === k} onClick={() => { setVariant(IC[k].v); setView("cooling"); }}>{k}</button>)}</div>
      <p className="note">{tx(VARIANTS[v].name)}. {t("The picture shows the flow. Drag to look around.", "Das Bild zeigt die Strömung. Ziehen zum Umsehen.")}</p>
      <table><tbody><tr><th scope="row">{t("Outer circuit", "Äußerer Kreislauf")}</th><td>{X[l][0]}</td></tr><tr><th scope="row">{t("Inner circuit", "Innerer Kreislauf")}</th><td>{X[l][1]}</td></tr><tr><th scope="row">{t("In practice", "In der Praxis")}</th><td>{X[l][2]}</td></tr></tbody></table>
      {c.cooling === "IC611" && <p className="note">{t("With a separate outer fan this becomes IC616.", "Mit einem Fremdlüfter außen wird daraus IC616.")}</p>}{c.cooling === "IC81W" && <p className="note">{t("If the inner fan also has its own motor, the code is IC86W.", "Hat auch der Innenlüfter einen eigenen Motor, heißt der Code IC86W.")}</p>}
      <section className="stack sec"><h2>{t("Temperatures now", "Temperaturen jetzt")}</h2>
        <KV rows={[[t("Winding", "Wicklung"), num(T.wind, 1) + " °C"], [t("Winding when settled", "Wicklung im Endzustand"), num(now.wind) + " °C"], [t("Frame", "Gehäuse"), num(T.frame, 1) + " °C"], [t("Bearing", "Lager"), num(T.bearing, 1) + " °C"], [t("Cooling compared with rated", "Kühlung gegenüber Bemessung"), num(coolingFactor(engine.cool, engine.n / m.rated.n) * 100) + " %"]]} />
        <StartStop /><StarterPicker /><SupplyControls /><LoadControls />
        <Slider label={t("Room temperature", "Raumtemperatur")} unit="°C" value={c.ambient} min={-20} max={60} onChange={(ambient) => configure({ ambient })} />
        {c.cooling === "IC81W" && <Slider label={t("Water temperature", "Wassertemperatur")} unit="°C" value={c.water} min={5} max={45} onChange={(water) => configure({ water })} />}
        <Check label={c.cooling === "IC81W" ? t("Interrupt the water flow", "Wasserfluss unterbrechen") : c.cooling === "IC416" ? t("Stop the separate fan", "Fremdlüfter ausschalten") : t("Block most of the air flow", "Luftstrom größtenteils blockieren")} on={F === "water" || F === "fanLoss" || F === "blockedFan"} onChange={(on) => configure({ fault: on ? (c.cooling === "IC81W" ? "water" : c.cooling === "IC416" ? "fanLoss" : "blockedFan") : null })} />
        <p className="note">{t("Heating runs faster than time", "Die Erwärmung läuft schneller als die Zeit")}: <button type="button" className="btn" onClick={() => set((s) => ({ heat: s.heat === 600 ? 60 : 600 }))}>{num(useUI.getState().heat)} ×</button></p></section>
      <section className="stack sec"><h2>{t("Why low speed is difficult", "Warum niedrige Drehzahl schwierig ist")}</h2>
        <Chart data={data} x="f" xLabel={t("Converter frequency in Hz", "Umrichterfrequenz in Hz")} yLabel={t("settled winding temperature in °C", "Endtemperatur der Wicklung in °C")} yMin={0} yMax={260} curves={[{ key: "own", name: t("Fan on the shaft (IC411)", "Lüfter auf der Welle (IC411)"), color: "#c8281a", unit: "°C", digits: 0 }, { key: "sep", name: t("Separate fan (IC416)", "Fremdlüfter (IC416)"), color: "#1b8fb0", unit: "°C", digits: 0 }]} />
        <Slider label={t("Constant load torque", "Konstantes Lastmoment")} unit="%" value={level} min={10} max={120} step={5} onChange={setLevel} />
        <p>{t("Torque needs current, and current makes heat at any speed. A shaft fan loses its air flow exactly when the motor turns slowly.", "Drehmoment braucht Strom, und Strom erzeugt bei jeder Drehzahl Wärme. Ein Wellenlüfter verliert seinen Luftstrom genau dann, wenn der Motor langsam dreht.")}</p>
        {adv && <Formula>C · dϑ/dt = P<sub>V</sub> − G · (ϑ − ϑ<sub>K</sub>)</Formula>}<p className="note">{t("Two-body model: winding and frame. The rated temperature rise of 75 K, the time constants and the shape of the cooling curve are chosen for teaching.", "Zwei-Körper-Modell: Wicklung und Gehäuse. Die Bemessungserwärmung von 75 K, die Zeitkonstanten und die Form der Kühlkurve sind für das Lernen gewählt.")}</p></section>
    </>
  );
}
