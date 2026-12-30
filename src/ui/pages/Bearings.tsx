import { useState } from "react";
import { Mount, VARIANTS } from "../../data/variants";
import { num, t } from "../../i18n";
import { expansion } from "../../sim/bearing";
import { set, setVariant, setView, useUI } from "../../store";
import { Check, Formula, KV, Seg, Slider, Tabs } from "../kit";

type B = "ball" | "roller" | "sleeve";
const TXT: Record<B, [string, string, string, string]> = {
  ball: ["Balls in deep grooves carry radial load and some axial load in both directions. The standard in most motors.", "Kugeln in tiefen Rillen tragen radiale und in beide Richtungen auch etwas axiale Last. Standard in den meisten Motoren.", "Point contact, low friction, high speed.", "Punktberührung, wenig Reibung, hohe Drehzahl."],
  roller: ["Cylinders touch the rings along a line and carry much more radial load, for example from a belt. Most designs carry no axial load.", "Zylinder berühren die Ringe entlang einer Linie und tragen viel mehr radiale Last, etwa von einem Riemen. Die meisten Bauarten tragen keine axiale Last.", "Needs a certain minimum load, otherwise the rollers slide. Not suitable for unloaded couplings.", "Braucht eine Mindestlast, sonst gleiten die Rollen. Ungeeignet für unbelastete Kupplungen."],
  sleeve: ["The shaft floats on an oil film and touches nothing. Used in large medium-voltage motors, above all with two poles.", "Die Welle schwimmt auf einem Ölfilm und berührt nichts. Üblich bei großen Mittelspannungsmotoren, vor allem zweipoligen.", "Practically no wear at speed, good damping. Needs oil and hardly carries any axial load; the coupling must hold the shaft in place.", "Bei Drehzahl praktisch verschleißfrei, gute Dämpfung. Braucht Öl und trägt kaum axiale Last; die Kupplung muss die Welle axial halten."],
};
function Pic({ k }: { k: B }) {
  const n = k === "ball" ? 9 : 14;
  return (
    <svg className="pic" viewBox="0 0 520 220" role="img" aria-label={t("Bearing seen from the front and in section", "Lager von vorn und im Schnitt")}>
      {k === "sleeve" ? <><circle cx={110} cy={110} r={96} fill="#81909a" /><circle cx={110} cy={110} r={72} fill="#c99b45" /><circle cx={110} cy={110} r={58} fill="#f0b429" /><circle cx={114} cy={115} r={50} fill="#c6cdd1" stroke="#51606a" /><path d="M96,88 a30,30 0 0 1 40,6" fill="none" stroke="#1f282d" strokeWidth={3} /><path d="M140,86 l-3,12 -9,-7 z" />
        <rect x={270} y={40} width={200} height={26} fill="#c99b45" /><rect x={270} y={154} width={200} height={26} fill="#c99b45" /><rect x={270} y={66} width={200} height={6} fill="#f0b429" /><rect x={270} y={151} width={200} height={3} fill="#f0b429" /><rect x={240} y={72} width={260} height={79} fill="#c6cdd1" stroke="#51606a" /><rect x={362} y={24} width={16} height={172} fill="none" stroke="#7a5a10" strokeWidth={4} /></>
        : <><circle cx={110} cy={110} r={100} fill="#b9c1c6" stroke="#51606a" /><circle cx={110} cy={110} r={80} fill="#eef2f2" /><circle cx={110} cy={110} r={53} fill="#b9c1c6" stroke="#51606a" /><circle cx={110} cy={110} r={36} fill="#f6f8f7" stroke="#51606a" /><circle cx={110} cy={110} r={66.5} fill="none" stroke="#c99b45" strokeWidth={5} />{Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <circle key={i} cx={110 + 66.5 * Math.cos(a)} cy={110 + 66.5 * Math.sin(a)} r={k === "ball" ? 14 : 10} fill="#dfe5e6" stroke="#51606a" strokeWidth={2} />; })}
          {[0, 1].map((s) => <g key={s} transform={s ? "translate(0,220) scale(1,-1)" : ""}><rect x={300} y={14} width={90} height={24} fill="#b9c1c6" stroke="#51606a" />{k === "ball" ? <circle cx={345} cy={52} r={19} fill="#dfe5e6" stroke="#51606a" strokeWidth={2} /> : <rect x={318} y={38} width={54} height={28} fill="#dfe5e6" stroke="#51606a" strokeWidth={2} />}<rect x={300} y={66} width={90} height={18} fill="#b9c1c6" stroke="#51606a" /><rect x={294} y={44} width={8} height={18} fill="#f0b429" /><rect x={388} y={44} width={8} height={18} fill="#f0b429" /></g>)}<rect x={270} y={84} width={170} height={52} fill="#c6cdd1" stroke="#51606a" /></>}
      <path d="M345,216 v-22" stroke="#d9691a" strokeWidth={5} /><path d="M337,198 l8,-12 8,12 z" fill="#d9691a" /><text x={358} y={212}>{t("radial load", "radiale Last")}</text>{k === "ball" && <><path d="M446,110 h40" stroke="#0b6a80" strokeWidth={5} /><path d="M484,102 l12,8 -12,8 z" fill="#0b6a80" /><text x={446} y={96}>{t("axial", "axial")}</text></>}
    </svg>
  );
}
function Types() {
  const [k, setK] = useState<B>("ball"), [dT, setDT] = useState(45), [fixed, setFixed] = useState(false), dx = expansion(0.36, dT) * 1000, x = TXT[k];
  return (
    <div className="stack">
      <Seg label={t("Bearing type", "Lagerart")} value={k} onChange={setK} options={[["ball", t("Deep-groove ball", "Rillenkugellager")], ["roller", t("Cylindrical roller", "Zylinderrollenlager")], ["sleeve", t("Sleeve bearing", "Gleitlager")]]} />
      <div className="well"><Pic k={k} /></div><p>{t(x[0], x[1])}</p><p className="note">{t(x[2], x[3])}</p>
      <p className="legend"><span><i style={{ background: "#b9c1c6" }} />{t("rings, shaft", "Ringe, Welle")}</span><span><i style={{ background: "#c99b45" }} />{k === "sleeve" ? t("bearing shell", "Lagerschale") : t("cage", "Käfig")}</span><span><i style={{ background: "#f0b429" }} />{k === "sleeve" ? t("oil film (enlarged)", "Ölfilm (vergrößert)") : t("grease", "Fett")}</span></p>
      <div className="row"><button type="button" className="btn" onClick={() => { setVariant(k === "sleeve" ? "D" : "A"); setView("bearing"); }}>{t("Show it in the 3D motor", "Im 3D-Motor zeigen")}</button></div>
      <section className="stack sec"><h2>{t("Fixed and floating side", "Fest- und Loslager")}</h2><p>{t("A warm shaft gets longer. One bearing holds the shaft in place, the other must let it move.", "Eine warme Welle wird länger. Ein Lager hält die Welle fest, das andere muss ihr Raum lassen.")}</p>
        <div className="well"><svg className="pic" viewBox="0 0 520 120" role="img" aria-label={t("Shaft growth", "Wellendehnung")}><rect x={40} y={14} width={430} height={12} fill="#4a7282" /><rect x={40} y={94} width={430} height={12} fill="#4a7282" /><rect x={20} y={48} width={450 + (fixed ? 0 : dx * 60)} height={24} fill="#c6cdd1" stroke="#51606a" />{fixed && <path d={`M60,60 Q250,${60 - dx * 70} 440,60`} stroke="#c8281a" fill="none" strokeWidth={3} strokeDasharray="6 4" />}{[70, 420].map((q, i) => { const s = i && !fixed ? dx * 60 : 0; return <g key={q}><rect x={q + s} y={26} width={30} height={22} fill={fixed ? "#e08a7c" : "#b9c1c6"} stroke="#51606a" /><rect x={q + s} y={72} width={30} height={22} fill={fixed ? "#e08a7c" : "#b9c1c6"} stroke="#51606a" /></g>; })}<text x={62} y={118} style={{ fontSize: 13 }}>{t("fixed", "fest")}</text><text x={418} y={118} style={{ fontSize: 13 }}>{fixed ? t("also fixed", "auch fest") : t("floating", "lose")}</text></svg></div>
        <Slider label={t("Shaft warmer than the housing by", "Welle wärmer als das Gehäuse um")} unit="K" value={dT} min={0} max={80} onChange={setDT} /><Check label={t("Fix both sides (wrong)", "Beide Seiten festlegen (falsch)")} on={fixed} onChange={setFixed} />
        <Formula>ΔL = α · L · ΔT = {num(dx, 2)} mm</Formula>{fixed && <p className="errbox">{t("The growing shaft presses both bearings against their stops. They run hot and fail early.", "Die wachsende Welle drückt beide Lager gegen ihre Anschläge. Sie laufen heiß und fallen früh aus.")}</p>}</section>
      <section className="stack sec"><h2>{t("Insulated bearings", "Isolierte Lager")}</h2><p>{t("Converters, and unevenness in large motors, can create a voltage along the shaft. If it discharges through the bearing, each spark melts a tiny crater. An insulated bearing interrupts the path, a grounding brush offers a better one.", "Umrichter und Unsymmetrien großer Motoren können eine Spannung entlang der Welle erzeugen. Entlädt sie sich durch das Lager, schmilzt jeder Funke einen winzigen Krater. Ein isoliertes Lager unterbricht den Weg, eine Erdungsbürste bietet einen besseren.")}</p>
        <div className="row"><button type="button" className="btn" onClick={() => { setVariant("B"); setView("exterior"); set((s) => ({ selected: "insulatedBearing", options: { ...s.options, insulated: true, groundBrush: true }, frame: 0.15 })); }}>{t("Show insulation and brush", "Isolierung und Bürste zeigen")}</button></div></section>
    </div>
  );
}
const IM: [Mount, string, string, string, string][] = [["B3", "Feet, horizontal shaft", "Füße, Welle waagerecht", "Stands on a base frame. The feet take up the torque.", "Steht auf einem Grundrahmen. Die Füße nehmen das Drehmoment auf."], ["B5", "Flange, no feet", "Flansch, keine Füße", "Bolted straight to the machine, which carries the weight.", "Direkt an die Maschine geschraubt; diese trägt das Gewicht."], ["B35", "Feet and flange", "Füße und Flansch", "Centres on the machine and still stands on a frame.", "Zentriert an der Maschine und steht zugleich auf einem Rahmen."], ["V1", "Flange, shaft down", "Flansch, Welle nach unten", "For vertical pumps. The bearings also carry the weight of the rotor. A rain cover may be needed.", "Für senkrechte Pumpen. Die Lager tragen auch das Rotorgewicht. Ein Schutzdach kann nötig sein."]];
function Mounting() {
  const m = useUI((s) => s.mount), v = useUI((s) => s.variant), x = IM.find((q) => q[0] === m)!, V = VARIANTS[v];
  return (
    <div className="stack"><p>{t("The IM code tells how the motor is held and where the shaft points.", "Der IM-Code sagt, wie der Motor befestigt ist und wohin die Welle zeigt.")}</p>
      <div className="row">{IM.map(([k]) => <button key={k} type="button" className="btn" aria-pressed={m === k} disabled={!V.mounts.includes(k)} onClick={() => { set({ mount: k }); setView("exterior"); }}>IM {k}</button>)}</div>
      {V.mounts.length < 4 && <p className="note">{t("Some mountings do not exist for this construction.", "Manche Bauformen gibt es bei dieser Bauweise nicht.")} <button type="button" className="btn" onClick={() => setVariant("A")}>{t("Use motor A", "Motor A verwenden")}</button></p>}
      <h2>IM {x[0]}: {t(x[1], x[2])}</h2><p>{t(x[3], x[4])}</p>
      <KV rows={[[t("Shaft height in the model", "Achshöhe im Modell"), "160 mm"], [t("Shaft end diameter", "Durchmesser Wellenende"), "42 mm"], [t("Shaft end length", "Länge Wellenende"), "110 mm"]]} />
      <p className="note">{t("Shaft height is the distance from the feet to the middle of the shaft. IEC 60072-1 standardises such dimensions, so that motors can be exchanged. Always check the drawing, not only the frame size.", "Die Achshöhe ist der Abstand von den Füßen zur Wellenmitte. IEC 60072-1 vereinheitlicht solche Maße, damit Motoren austauschbar sind. Immer die Maßzeichnung prüfen, nicht nur die Baugröße.")}</p></div>
  );
}
export function Bearings() {
  useUI((s) => s.lang); const [tab, setTab] = useState<"b" | "m">("b");
  return <><h1>{t("Bearings and mounting", "Lager und Bauform")}</h1><Tabs label={t("Topic", "Thema")} value={tab} onChange={(v) => { setTab(v); setView(v === "m" ? "exterior" : "bearing"); }} options={[["b", t("Bearings", "Lager")], ["m", t("Mounting", "Bauform")]]} />{tab === "b" ? <Types /> : <Mounting />}<p className="warnbox">{t("Principles only. Bearing size, lubrication and replacement belong to the manufacturer's documentation and qualified staff.", "Nur Grundlagen. Lagergröße, Schmierung und Austausch gehören in die Herstellerunterlagen und in die Hände von Fachkräften.")}</p></>;
}
