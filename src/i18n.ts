import { ui, useUI } from "./store";
export interface L10n { en: string; de: string }
/** Both languages stand next to each other in the source, so a translation cannot be missing. */
export const t = (en: string, de: string) => (ui().lang === "de" ? de : en);
export const tx = (l: L10n) => l[ui().lang];
export const useLang = () => useUI((s) => s.lang);
export const rpm = () => t("rpm", "1/min");
const cache = new Map<string, Intl.NumberFormat>();
export function num(x: number, digits = 0) {
  if (!Number.isFinite(x)) return "–";
  const k = ui().lang + digits;
  let f = cache.get(k);
  if (!f) cache.set(k, (f = new Intl.NumberFormat(ui().lang === "de" ? "de-DE" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })));
  return f.format(Math.abs(x) < 0.5 * 10 ** -digits ? 0 : x);
}
export const kw = (w: number) => num(w / 1000, Math.abs(w) < 9950 ? 2 : 1) + " kW";
