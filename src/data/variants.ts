import type { L10n } from "../i18n";
import type { Config } from "../sim/engine";
import { Cooling } from "../sim/thermal";
export type VariantId = "A" | "B" | "C" | "D" | "E" | "F" | "G";
export type Body = "ribbed" | "modular" | "open";
export type Mount = "B3" | "B5" | "B35" | "V1";
export interface Variant { name: L10n; short: L10n; body: Body; mv: boolean; cooling: Cooling; volts: number[]; kw: [number, number]; ip: string; ic: string; mounts: Mount[]; sleeve: boolean; ex?: boolean; preset: Partial<Config> }
export const VOLTS = [400, 690, 3300, 6000, 6600, 10000, 11000];
export const POWERS = [7.5, 15, 45, 90, 160, 250, 400, 500, 800, 1000, 2000, 5000];
const LV = [400, 690], MV = [3300, 6000, 6600, 10000, 11000];
/** Seven fictional constructions with an educational compatibility range. The ranges are teaching rules, not a catalogue. */
export const VARIANTS: Record<VariantId, Variant> = {
  A: { name: { en: "Low-voltage motor, IC411", de: "Niederspannungsmotor, IC411" }, short: { en: "LV IC411", de: "NS IC411" }, body: "ribbed", mv: false, cooling: "IC411", volts: LV, kw: [7.5, 1000], ip: "IP55", ic: "IC411", mounts: ["B3", "B5", "B35", "V1"], sleeve: false, preset: { pn: 15000, un: 400, poles: 4, starter: "dol" } },
  B: { name: { en: "Low-voltage inverter-duty motor, IC416", de: "Niederspannungsmotor für Umrichterbetrieb, IC416" }, short: { en: "LV inverter-duty IC416", de: "NS Umrichter IC416" }, body: "ribbed", mv: false, cooling: "IC416", volts: LV, kw: [7.5, 1000], ip: "IP55", ic: "IC416", mounts: ["B3", "B5", "B35", "V1"], sleeve: false, preset: { pn: 45000, un: 400, poles: 4, starter: "vfd" } },
  C: { name: { en: "Medium-voltage compact motor, IC411", de: "Kompakter Mittelspannungsmotor, IC411" }, short: { en: "MV compact IC411", de: "MS kompakt IC411" }, body: "ribbed", mv: true, cooling: "IC411", volts: MV, kw: [160, 1000], ip: "IP55", ic: "IC411", mounts: ["B3", "V1"], sleeve: false, preset: { pn: 400e3, un: 6000, poles: 2, starter: "dol" } },
  D: { name: { en: "Medium-voltage modular motor, IC611 air-to-air", de: "Modularer Mittelspannungsmotor, IC611 Luft-Luft" }, short: { en: "MV modular IC611", de: "MS modular IC611" }, body: "modular", mv: true, cooling: "IC611", volts: MV, kw: [400, 5000], ip: "IP55", ic: "IC611", mounts: ["B3"], sleeve: true, preset: { pn: 1e6, un: 6000, poles: 4, starter: "dol" } },
  E: { name: { en: "Medium-voltage modular motor, IC81W air-to-water", de: "Modularer Mittelspannungsmotor, IC81W Luft-Wasser" }, short: { en: "MV modular IC81W", de: "MS modular IC81W" }, body: "modular", mv: true, cooling: "IC81W", volts: MV, kw: [400, 5000], ip: "IP55", ic: "IC81W", mounts: ["B3"], sleeve: true, preset: { pn: 2e6, un: 11000, poles: 4, starter: "vfd" } },
  F: { name: { en: "Open ventilated motor, IC01", de: "Durchzugsbelüfteter Motor, IC01" }, short: { en: "Open IC01", de: "Offen IC01" }, body: "open", mv: false, cooling: "IC01", volts: [400, 690, 3300, 6000, 6600], kw: [90, 2000], ip: "IP23", ic: "IC01", mounts: ["B3"], sleeve: false, preset: { pn: 250e3, un: 690, poles: 4, starter: "soft" } },
  G: { name: { en: "Representative explosion-protected construction", de: "Beispielhafte explosionsgeschützte Bauweise" }, short: { en: "Ex construction", de: "Ex-Bauweise" }, body: "ribbed", mv: false, cooling: "IC411", volts: LV, kw: [7.5, 400], ip: "IP55", ic: "IC411", mounts: ["B3", "B5", "B35", "V1"], sleeve: false, ex: true, preset: { pn: 45000, un: 400, poles: 4, starter: "dol" } },
};
/** Power range that is sensible for each voltage in this training model, in kW. */
const RANGE: Record<number, [number, number]> = { 400: [7.5, 500], 690: [7.5, 1000], 3300: [160, 2000], 6000: [160, 5000], 6600: [160, 5000], 10000: [400, 5000], 11000: [400, 5000] };
export interface Issue { hard: boolean; text: L10n }
export const volt = (u: number) => (u < 1000 ? u + " V" : u / 1000 + " kV");
export function compat(v: VariantId, c: Pick<Config, "un" | "pn" | "starter" | "cooling" | "f" | "load">, mount: Mount = "B3"): Issue[] {
  const V = VARIANTS[v], kw = c.pn / 1000, out: Issue[] = [], add = (hard: boolean, en: string, de: string) => out.push({ hard, text: { en, de } });
  if (!V.volts.includes(c.un)) add(true, `This construction is not offered for ${volt(c.un)} here.`, `Diese Bauweise gibt es hier nicht für ${volt(c.un).replace(".", ",")}.`);
  const R = RANGE[c.un]; if (kw < Math.max(V.kw[0], R[0]) || kw > Math.min(V.kw[1], R[1])) add(true, "Power and voltage do not fit together for this construction.", "Leistung und Spannung passen bei dieser Bauweise nicht zusammen.");
  if (!V.mounts.includes(mount)) add(true, "This mounting is not available for the construction.", "Diese Aufstellung gibt es für die Bauweise nicht.");
  if (c.starter === "yd" && c.un > 690) add(true, "Star-delta starting is only offered for low-voltage motors here.", "Stern-Dreieck-Anlauf gibt es hier nur für Niederspannungsmotoren.");
  if (c.starter === "vfd" && V.cooling === "IC411" && c.f < 25 && c.load !== "pump" && c.load !== "fan") add(false, "The shaft fan cools little at this low speed. Separate ventilation or less torque may be needed.", "Der Eigenlüfter kühlt bei dieser niedrigen Drehzahl wenig. Fremdlüftung oder weniger Drehmoment kann nötig sein.");
  if (V.ex) add(false, "Fictional model without any certification. Real use in hazardous areas needs a verified certificate.", "Fiktives Modell ohne Zertifikat. Echter Einsatz im Ex-Bereich braucht ein geprüftes Zertifikat.");
  if (V.ex && c.starter === "vfd") add(false, "In hazardous areas motor and converter must be approved together.", "Im Ex-Bereich müssen Motor und Umrichter gemeinsam zugelassen sein.");
  return out;
}
export const valid = (v: VariantId, un: number, kw: number) => compat(v, { un, pn: kw * 1000, starter: "dol", cooling: VARIANTS[v].cooling, f: 50, load: "pump" }, VARIANTS[v].mounts[0]).every((i) => !i.hard);
