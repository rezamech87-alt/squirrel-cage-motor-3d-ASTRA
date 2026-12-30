import { useState } from "react";
import { num, t } from "../../i18n";
import { useUI } from "../../store";
import { KV, PageHead, Seg, Slider } from "../kit";

/** Thermal classes with their temperature limit and the usual rise limit at 40 °C coolant (resistance method, smaller machines). */
export const CLASSES = { B: [130, 80], F: [155, 105], H: [180, 125] } as const;
type C = keyof typeof CLASSES;
const LAYERS: [string, string, string, string, string][] = [
  ["Conductor insulation", "Leiterisolierung", "Enamel or tape around every wire. Keeps neighbouring wires apart.", "Lack oder Band um jeden Draht. Trennt benachbarte Drähte.", "#e4a04e"],
  ["Turn insulation", "Windungsisolierung", "Separates the turns of one coil. Stressed most by steep converter pulses.", "Trennt die Windungen einer Spule. Wird durch steile Umrichterpulse am stärksten belastet.", "#c9742d"],
  ["Phase insulation", "Phasenisolierung", "Separates coils of different phases, in the slot and in the end turns.", "Trennt Spulen verschiedener Phasen, in der Nut und im Wickelkopf.", "#7b5cc4"],
  ["Ground-wall insulation", "Hauptisolierung", "Separates the whole coil from the earthed steel. In medium-voltage motors this is a thick mica layer.", "Trennt die ganze Spule vom geerdeten Stahl. Bei Mittelspannung eine dicke Glimmerschicht.", "#e6dcc0"],
];
export function SlotSection({ form, sel, onSel }: { form: boolean; sel?: number; onSel?: (i: number) => void }) {
  const wires: [number, number][] = []; for (let r = 0; r < 14; r++) for (let q = 0; q < 6; q++) wires.push([0, 0].map((_, k) => (k ? 62 + r * 15.4 + (r > 6 ? 16 : 0) : 134 + q * 17.6 + (r % 2 ? 7 : 0))) as [number, number]);
  const on = (i: number) => ({ onClick: () => onSel?.(i), style: { cursor: onSel ? "pointer" : undefined }, stroke: sel === i ? "#0b6a80" : "none", strokeWidth: 4 });
  return (
    <svg className="pic" viewBox="0 0 380 330" role="img" aria-label={t("Cross-section of a stator slot", "Querschnitt einer Statornut")}>
      <rect width={380} height={330} fill="#76828a" />{Array.from({ length: 11 }, (_, i) => <line key={i} x1={i * 38} x2={i * 38} y1={0} y2={330} stroke="#6b767d" />)}
      <path d="M115,30 H265 V292 H222 V330 H158 V292 H115 Z" fill="#dfe5e6" /><rect x={118} y={33} width={144} height={252} fill={LAYERS[3][4]} {...on(3)} />
      {form ? [48, 170].map((y) => <g key={y}><rect x={136} y={y} width={108} height={104} fill={LAYERS[1][4]} {...on(1)} />{[0, 1, 2, 3, 4].map((r) => [0, 1].map((q) => <rect key={`${r}${q}`} x={141 + q * 50} y={y + 5 + r * 19.4} width={48} height={16.4} rx={2} fill="#bd7440" {...on(0)} strokeWidth={sel === 0 ? 3 : 1.5} stroke={sel === 0 ? "#0b6a80" : LAYERS[0][4]} />))}</g>)
        : <><rect x={126} y={48} width={128} height={230} fill="#efe6cf" {...on(1)} />{wires.map(([x, y], i) => <circle key={i} cx={x + 4} cy={y} r={7.4} fill="#bd7440" stroke={sel === 0 ? "#0b6a80" : LAYERS[0][4]} strokeWidth={sel === 0 ? 2.6 : 1.6} onClick={() => onSel?.(0)} style={{ cursor: "pointer" }} />)}</>}
      <rect x={122} y={form ? 156 : 163} width={136} height={form ? 10 : 9} fill={LAYERS[2][4]} {...on(2)} /><rect x={122} y={284} width={136} height={12} fill="#8e4632" /><text x={190} y={320} textAnchor="middle">{t("Air gap", "Luftspalt")}</text><text x={14} y={24} fill="#fff" style={{ fill: "#fff" }}>{t("Steel", "Stahl")}</text>
    </svg>
  );
}
export function Insulation() {
  useUI((s) => s.lang); const [form, setForm] = useState<"r" | "f">("r"), [sel, setSel] = useState(3), [cl, setCl] = useState<C>("F"), [amb, setAmb] = useState(40), [rise, setRise] = useState(80), [lim, allow] = CLASSES[cl], hot = 10, top = amb + rise + hot, ok = top <= lim, k = 440 / 200;
  const life = 2 ** ((lim - top) / 10);
  return (
    <div className="stack-lg">
      <PageHead title={t("Insulation system", "Isoliersystem")}>{t("Insulation keeps copper apart from copper and from steel. Heat ages it, so temperature decides how long a motor lives.", "Die Isolierung trennt Kupfer von Kupfer und von Stahl. Wärme lässt sie altern, deshalb entscheidet die Temperatur über die Lebensdauer.")}</PageHead>
      <section className="duo"><div className="well"><SlotSection form={form === "f"} sel={sel} onSel={setSel} /></div><div className="stack">
        <Seg label={t("Winding type", "Wicklungsart")} value={form} onChange={setForm} options={[["r", t("Random-wound (low voltage)", "Runddraht (Niederspannung)")], ["f", t("Form-wound (medium voltage)", "Formspulen (Mittelspannung)")]]} />
        <p>{form === "r" ? t("Many thin round wires fall into the slot in no fixed order. Two neighbouring wires can belong to the first and last turn, so the voltage between them can be high.", "Viele dünne Runddrähte liegen ohne feste Ordnung in der Nut. Benachbarte Drähte können zur ersten und letzten Windung gehören; dann ist die Spannung zwischen ihnen hoch.") : t("Flat copper bars are bent to an exact shape and taped before they go into the slot. Every turn has a known neighbour, which is needed for thousands of volts.", "Flache Kupferleiter werden exakt vorgeformt und umwickelt, bevor sie in die Nut kommen. Jede Windung hat einen bekannten Nachbarn; das ist bei tausenden Volt nötig.")}</p>
        <table><tbody>{LAYERS.map(([en, de, a, b, c], i) => <tr key={en} onClick={() => setSel(i)} style={{ cursor: "pointer", background: sel === i ? "var(--accentbg)" : undefined }}><td style={{ width: 24 }}><i style={{ display: "inline-block", width: 14, height: 14, background: c, border: "1px solid #81909a" }} /></td><td><button type="button" style={{ background: "none", border: 0, padding: 0, fontWeight: 600, cursor: "pointer" }} onClick={() => setSel(i)}>{t(en, de)}</button><br />{t(a, b)}</td></tr>)}</tbody></table>
        <p className="note">{t("Layer thickness is drawn larger than real. This is no rewinding instruction.", "Schichtdicken sind größer gezeichnet als in Wirklichkeit. Dies ist keine Anleitung zum Neuwickeln.")}</p></div></section>
      <section className="stack"><h2>{t("Temperature classes", "Wärmeklassen")}</h2><div className="duo"><div className="stack">
        <Seg label={t("Class", "Klasse")} value={cl} onChange={setCl} options={[["B", "B"], ["F", "F"], ["H", "H"]]} /><Slider label={t("Coolant temperature", "Kühlmitteltemperatur")} unit="°C" value={amb} min={0} max={60} onChange={setAmb} /><Slider label={t("Temperature rise of the winding", "Erwärmung der Wicklung")} unit="K" value={rise} min={20} max={140} onChange={setRise} />
        <div className="row"><button type="button" className="btn" onClick={() => { setCl("F"); setRise(80); setAmb(40); }}>{t("Class F used to B", "Klasse F, genutzt nach B")}</button><button type="button" className="btn" onClick={() => setRise(allow)}>{t("Full rise of the class", "Volle Erwärmung der Klasse")}</button></div></div>
        <div className="stack"><div className="well"><svg className="pic" viewBox="0 0 480 110" role="img" aria-label={t("Temperature up to the hot spot", "Temperatur bis zum Heißpunkt")}>{[[0, amb, "#a9c6cf", t("coolant", "Kühlmittel")], [amb, rise, "#e8a05a", t("rise", "Erwärmung")], [amb + rise, hot, "#c8281a", ""]].map(([a, w, c, n]) => <g key={String(c)}><rect x={(a as number) * k} y={24} width={Math.max(0, (w as number) * k)} height={36} fill={c as string} /><text x={(a as number) * k + 6} y={47}>{n}</text></g>)}<line x1={lim * k} x2={lim * k} y1={8} y2={78} stroke="#1f282d" strokeWidth={3} /><text x={lim * k - 6} y={18} textAnchor="end">{t("limit", "Grenze")} {cl}: {lim} °C</text><text x={0} y={98}>{t("Hottest point", "Heißester Punkt")}: {top} °C</text></svg></div>
          <p className={ok ? "statusbox" : "errbox"} data-tone="good">{ok ? t(`${lim - top} K reserve to the class limit.`, `${lim - top} K Reserve bis zur Klassengrenze.`) : t(`${top - lim} K above the class limit. The insulation ages much faster.`, `${top - lim} K über der Klassengrenze. Die Isolierung altert deutlich schneller.`)}</p>
          <KV rows={[[t("Life compared with running at the limit (10 K rule)", "Lebensdauer gegenüber Betrieb an der Grenze (10-K-Regel)"), "≈ " + num(life, life < 10 ? 1 : 0) + " ×"]]} /></div></div>
        <p>{t("“Class F, temperature rise B” means: the material stands 155 °C, but the motor only heats up as far as class B allows. The reserve gives longer life or room for warm surroundings.", "„Klasse F, Erwärmung nach B“ heißt: Das Material verträgt 155 °C, der Motor erwärmt sich aber nur so weit, wie Klasse B erlaubt. Die Reserve bringt längere Lebensdauer oder Spielraum für warme Umgebung.")}</p>
        <p className="warnbox">{t("The reserve is no automatic permission for more load. Torque limits, bearings, rotor temperature and certificates may be reached first.", "Die Reserve ist keine automatische Erlaubnis für mehr Last. Drehmomentgrenzen, Lager, Rotortemperatur und Zertifikate können früher begrenzen.")}</p>
        <p className="note">{t("Typical values at 40 °C coolant with 10 K allowance for the hot spot. IEC 60034-1 has different limits by size and measuring method. The 10 K rule is a rough rule of thumb.", "Typische Werte bei 40 °C Kühlmittel mit 10 K Zuschlag für den Heißpunkt. IEC 60034-1 nennt je nach Größe und Messverfahren andere Grenzen. Die 10-K-Regel ist eine grobe Faustregel.")}</p></section>
    </div>
  );
}
