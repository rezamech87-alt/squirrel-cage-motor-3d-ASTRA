import type { L10n } from "../i18n";
type Opt = [string, string, string]; // value, English, German
export interface Field { k: string; en: string; de: string; unit?: string; opts?: Opt[]; min?: number; max?: number; group: 0 | 1 | 2 | 3 }
const same = (...v: string[]): Opt[] => v.map((x) => [x, x, x]), yes: Opt[] = [["yes", "yes", "ja"], ["no", "no", "nein"]];
export const INQ_GROUPS: L10n[] = [{ en: "Electrical", de: "Elektrisch" }, { en: "Application", de: "Anwendung" }, { en: "Construction", de: "Ausführung" }, { en: "Accessories and scope", de: "Zubehör und Lieferumfang" }];
export const FIELDS: Field[] = [
  { k: "power", en: "Rated output", de: "Bemessungsleistung", unit: "kW", min: 0.5, max: 20000, group: 0 }, { k: "voltage", en: "Voltage", de: "Spannung", unit: "V", opts: same("400", "690", "3300", "6000", "6600", "10000", "11000"), group: 0 }, { k: "frequency", en: "Frequency", de: "Frequenz", unit: "Hz", opts: same("50", "60"), group: 0 },
  { k: "poles", en: "Number of poles", de: "Polzahl", opts: same("2", "4", "6", "8", "10", "12"), group: 0 }, { k: "speed", en: "Rated speed", de: "Bemessungsdrehzahl", unit: "1/min", min: 100, max: 3600, group: 0 },
  { k: "start", en: "Starting method", de: "Startverfahren", opts: [["dol", "Direct-on-line", "Direktstart"], ["yd", "Star-delta", "Stern-Dreieck"], ["soft", "Soft starter", "Softstarter"], ["vfd", "Frequency converter", "Frequenzumrichter"]], group: 0 }, { k: "operation", en: "Operation", de: "Betrieb", opts: [["grid", "on the grid", "am Netz"], ["vfd", "on a converter", "am Umrichter"]], group: 0 },
  { k: "load", en: "Driven machine", de: "Arbeitsmaschine", opts: [["pump", "Centrifugal pump", "Kreiselpumpe"], ["fan", "Fan", "Lüfter"], ["conveyor", "Conveyor", "Förderband"], ["crusher", "Crusher", "Brecher"], ["mixer", "Mixer", "Mischer"], ["compressor", "Compressor", "Verdichter"], ["hoist", "Hoist", "Hubwerk"]], group: 1 },
  { k: "duty", en: "Duty type", de: "Betriebsart", opts: same("S1", "S2", "S3", "S4", "S6"), group: 1 }, { k: "startTorque", en: "Starting torque needed", de: "Nötiges Anlaufmoment", unit: "% Tn", min: 5, max: 250, group: 1 }, { k: "inertia", en: "Load inertia at the shaft", de: "Lastträgheit an der Welle", unit: "kg·m²", min: 0, max: 100000, group: 1 }, { k: "starts", en: "Starts per hour", de: "Starts pro Stunde", unit: "1/h", min: 0, max: 60, group: 1 },
  { k: "ambient", en: "Ambient temperature", de: "Umgebungstemperatur", unit: "°C", min: -40, max: 70, group: 1 }, { k: "altitude", en: "Altitude", de: "Aufstellhöhe", unit: "m", min: 0, max: 5000, group: 1 }, { k: "hazard", en: "Hazardous area", de: "Ex-Bereich", opts: [["no", "no", "nein"], ["gas", "gas", "Gas"], ["dust", "dust", "Staub"]], group: 1 },
  { k: "mount", en: "Mounting", de: "Bauform", opts: [["B3", "IM B3", "IM B3"], ["B5", "IM B5", "IM B5"], ["B35", "IM B35", "IM B35"], ["V1", "IM V1", "IM V1"]], group: 2 }, { k: "cooling", en: "Cooling", de: "Kühlung", opts: same("IC411", "IC416", "IC01", "IC611", "IC81W"), group: 2 }, { k: "ip", en: "Degree of protection", de: "Schutzart", opts: same("IP23", "IP44", "IP55", "IP56", "IP65"), group: 2 },
  { k: "ins", en: "Insulation class", de: "Wärmeklasse", opts: same("B", "F", "H"), group: 2 }, { k: "rise", en: "Temperature rise to class", de: "Erwärmung nach Klasse", opts: same("B", "F", "H"), group: 2 }, { k: "bearing", en: "Bearings", de: "Lagerung", opts: [["ball", "ball bearings", "Kugellager"], ["roller", "roller at drive end", "Rollenlager A-Seite"], ["sleeve", "sleeve bearings", "Gleitlager"], ["insulated", "insulated at non-drive end", "B-Seite isoliert"]], group: 2 },
  { k: "cable", en: "Cable entry", de: "Kabeleinführung", opts: [["bottom", "from below", "von unten"], ["side", "from the side", "seitlich"]], group: 2 }, { k: "box", en: "Terminal box position", de: "Lage Klemmenkasten", opts: [["top", "top", "oben"], ["right", "right", "rechts"], ["left", "left", "links"]], group: 2 },
  { k: "sensors", en: "Temperature sensors", de: "Temperaturfühler", opts: [["ptc", "PTC", "PTC"], ["pt100", "Pt100", "Pt100"], ["both", "PTC and Pt100", "PTC und Pt100"], ["no", "none", "keine"]], group: 3 }, { k: "heater", en: "Space heater", de: "Stillstandsheizung", opts: yes, group: 3 }, { k: "encoder", en: "Encoder", de: "Drehgeber", opts: yes, group: 3 },
  { k: "testing", en: "Testing", de: "Prüfung", opts: [["routine", "routine test", "Stückprüfung"], ["type", "type test", "Typprüfung"], ["witness", "witnessed test", "Abnahme mit Zeugen"]], group: 3 }, { k: "docs", en: "Documentation", de: "Dokumentation", opts: [["standard", "standard", "Standard"], ["full", "drawings, curves, test records", "Zeichnungen, Kurven, Prüfprotokolle"]], group: 3 }, { k: "spares", en: "Spare parts", de: "Ersatzteile", opts: [["no", "none", "keine"], ["bearings", "bearing set", "Lagersatz"], ["full", "bearings, fan, sensors", "Lager, Lüfter, Fühler"]], group: 3 },
];
export type Inquiry = Record<string, string>;
export const EMPTY: Inquiry = { power: "90", voltage: "400", frequency: "50", poles: "4", speed: "1480", start: "dol", operation: "grid", load: "pump", duty: "S1", startTorque: "40", inertia: "2", starts: "2", ambient: "40", altitude: "500", hazard: "no", mount: "B3", cooling: "IC411", ip: "IP55", ins: "F", rise: "B", bearing: "ball", cable: "bottom", box: "top", sensors: "ptc", heater: "yes", encoder: "no", testing: "routine", docs: "full", spares: "bearings" };
export interface Offer { id: "A" | "B" | "C"; v: Record<string, string | undefined>; eff?: number; pf?: number; istart?: number; tstart?: number; mass?: number; h?: number; shaft?: number; torque?: string }
export type Kind = "deviation" | "missing" | "compat" | "ask" | "better";
export interface Finding { kind: Kind; field: string; text: L10n }
const VOLT = ["400", "690", "3300", "6000", "6600", "10000", "11000"], RANK = ["B", "F", "H"], IP = ["IP23", "IP44", "IP55", "IP56", "IP65"];
export const syncOf = (q: Inquiry) => (120 * +q.frequency) / +q.poles;
/** Three fictional offers with typical, deliberately built-in differences. */
export function makeOffers(q: Inquiry): Offer[] {
  const eff = Math.min(97.5, 90 + 1.5 * Math.log10(Math.max(1, +q.power)) * 1.6), h = +q.power < 20 ? 160 : +q.power < 60 ? 225 : +q.power < 120 ? 280 : +q.power < 300 ? 315 : 400, base = Object.fromEntries(FIELDS.map((f) => [f.k, q[f.k]])), r = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
  const otherV = VOLT[Math.max(0, VOLT.indexOf(q.voltage)) + (q.voltage === "11000" ? -1 : 1)], mass = Math.round(95 * (h / 160) ** 3);
  return [
    { id: "A", v: { ...base, sensors: q.sensors === "both" ? "ptc" : q.sensors, docs: undefined }, eff: r(eff), pf: 0.87, istart: 6.8, tstart: 210, mass, h, shaft: Math.round(h * 0.27) },
    { id: "B", v: { ...base, voltage: otherV, rise: "F", cooling: q.cooling === "IC411" ? "IC416" : "IC411", testing: undefined }, eff: r(eff + 0.9), pf: 0.89, istart: 7.6, tstart: 190, mass: Math.round(mass * 0.93), h, shaft: Math.round(h * 0.27) },
    { id: "C", v: { ...base, ip: q.ip === "IP23" ? "IP23" : IP[Math.max(0, IP.indexOf(q.ip) - 1)], box: q.box === "top" ? "right" : "top", hazard: "no", heater: undefined, ambient: "40", altitude: undefined }, eff: r(eff - 1.3), istart: 5.9, tstart: Math.max(20, +q.startTorque - 10), h: h + 35, shaft: Math.round(h * 0.3) },
  ];
}
const nice = (k: string, v: string | undefined): L10n => { const f = FIELDS.find((x) => x.k === k)!, o = f.opts?.find((x) => x[0] === v), u = f.unit ? " " + f.unit : ""; return v === undefined ? { en: "not stated", de: "keine Angabe" } : o ? { en: o[1] + u, de: o[2] + u } : { en: v + u, de: v + u }; };
export const valueText = nice;
export function checkOffer(q: Inquiry, o: Offer, all: Offer[] = []): Finding[] {
  const out: Finding[] = [], add = (kind: Kind, field: string, en: string, de: string) => out.push({ kind, field, text: { en, de } });
  for (const f of FIELDS) {
    const a = q[f.k], b = o.v[f.k]; if (b === undefined) { add("missing", f.k, `${f.en}: not stated`, `${f.de}: keine Angabe`); continue; } if (a === b) continue;
    if ((f.k === "ins" && RANK.indexOf(b) > RANK.indexOf(a)) || (f.k === "rise" && RANK.indexOf(b) < RANK.indexOf(a)) || (f.k === "ip" && IP.indexOf(b) > IP.indexOf(a)) || (f.k === "ambient" && +b >= +a) || (f.k === "altitude" && +b >= +a)) continue;
    add("deviation", f.k, `${f.en}: ${nice(f.k, b).en} instead of ${nice(f.k, a).en}`, `${f.de}: ${nice(f.k, b).de} statt ${nice(f.k, a).de}`);
  }
  if (o.v.voltage !== q.voltage) add("compat", "voltage", "The motor does not fit the available supply without a transformer or another winding.", "Der Motor passt ohne Transformator oder andere Wicklung nicht zum vorhandenen Netz.");
  if (o.v.cooling === "IC416" && q.cooling !== "IC416") add("compat", "cooling", "The separate fan needs its own supply, protection and monitoring.", "Der Fremdlüfter braucht eigene Versorgung, Schutz und Überwachung.");
  if (o.v.cooling === "IC411" && q.operation === "vfd") add("compat", "cooling", "A shaft fan on a converter: check the permissible torque at the lowest speed.", "Eigenlüfter am Umrichter: zulässiges Moment bei kleinster Drehzahl prüfen.");
  if (o.v.start === "yd" && +(o.v.voltage ?? 0) > 690) add("compat", "start", "Star-delta does not fit a medium-voltage motor here.", "Stern-Dreieck passt hier nicht zu einem Mittelspannungsmotor.");
  if (q.hazard !== "no") add(o.v.hazard === q.hazard ? "ask" : "compat", "hazard", o.v.hazard === q.hazard ? "Hazardous area: ask for the certificate with zone, group and temperature class." : "Hazardous area required, but the offer covers a safe area only.", o.v.hazard === q.hazard ? "Ex-Bereich: Zertifikat mit Zone, Gruppe und Temperaturklasse anfordern." : "Ex-Bereich gefordert, das Angebot gilt aber nur für sichere Bereiche.");
  if (o.tstart !== undefined && o.tstart * (q.start === "yd" ? 1 / 3 : 1) < +q.startTorque && q.start !== "vfd") add("compat", "startTorque", `Starting torque ${Math.round(o.tstart * (q.start === "yd" ? 1 / 3 : 1))} % is below the required ${q.startTorque} %.`, `Anlaufmoment ${Math.round(o.tstart * (q.start === "yd" ? 1 / 3 : 1))} % liegt unter den geforderten ${q.startTorque} %.`);
  if (o.pf === undefined) add("missing", "pf", "Power factor: not stated", "Leistungsfaktor: keine Angabe"); if (o.mass === undefined) add("missing", "mass", "Weight: not stated", "Gewicht: keine Angabe");
  if (+q.altitude > 1000) add("ask", "altitude", "Above 1,000 m the thinner air cools less. Ask for the output at this altitude.", "Über 1.000 m kühlt die dünnere Luft schlechter. Leistung für diese Höhe bestätigen lassen."); if (+q.ambient > 40) add("ask", "ambient", "Above 40 °C ambient. Ask for the output at this temperature.", "Über 40 °C Umgebung. Leistung für diese Temperatur bestätigen lassen.");
  if (q.operation === "vfd" && q.bearing !== "insulated") add("ask", "bearing", "Converter operation: ask about bearing currents, insulated bearing and winding insulation.", "Umrichterbetrieb: nach Lagerströmen, isoliertem Lager und Wicklungsisolierung fragen.");
  const best = Math.max(...all.map((x) => x.eff ?? 0)); if (o.eff !== undefined && all.length > 1 && o.eff === best) add("better", "eff", `Highest stated efficiency (${o.eff} %)`, `Höchster genannter Wirkungsgrad (${String(o.eff).replace(".", ",")} %)`);
  const hs = all.map((x) => x.h).filter((x) => x !== undefined); if (hs.length && o.h !== undefined && o.h !== hs[0]) add("compat", "h", `Shaft height ${o.h} mm differs from the other offers. The base frame must be checked.`, `Achshöhe ${o.h} mm weicht von den anderen Angeboten ab. Grundrahmen prüfen.`);
  add("ask", "commercial", "Clarify: validity, delivery terms, packing, warranty, test certificates, spare parts scope.", "Klären: Gültigkeit, Lieferbedingungen, Verpackung, Gewährleistung, Prüfzeugnisse, Umfang der Ersatzteile."); return out;
}
/** Cells with separators, quotes or line breaks are quoted; leading formula characters are defused for spreadsheets. */
export const csvCell = (s: string) => { const x = /^[=+\-@\t]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s) ? "'" + s : s; return /[";\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
export const toCsv = (rows: string[][]) => "\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n");
export const INQ_SCHEMA = "motor-inquiry/1.0";
export function parseInquiry(text: string): Inquiry | null {
  try { const d = JSON.parse(text); if (d?.schema !== INQ_SCHEMA || typeof d.inquiry !== "object" || !d.inquiry) return null; const out = { ...EMPTY };
    for (const f of FIELDS) { const v = d.inquiry[f.k]; if (v === undefined) continue; const s = String(v); if (f.opts ? !f.opts.some((o) => o[0] === s) : !(s.trim() !== "" && +s >= f.min! && +s <= f.max!)) return null; out[f.k] = s; } return out; } catch { return null; }
}
