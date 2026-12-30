import type { L10n } from "../i18n";
import type { Engine } from "./engine";
export interface Alarm { level: "warn" | "alarm"; text: L10n }
/** Teaching thresholds. They are no protection settings. */
export function alarms(e: Engine): Alarm[] {
  const out: Alarm[] = [], add = (level: Alarm["level"], en: string, de: string) => out.push({ level, text: { en, de } }), m = e.machine, F = e.cfg.fault, T = e.thermal;
  if (e.trip) out.push({ level: "alarm", text: TRIP[e.trip] });
  if (T.wind > 145) add("alarm", "Winding temperature very high", "Wicklungstemperatur sehr hoch"); else if (T.wind > 125) add("warn", "Winding temperature high", "Wicklungstemperatur hoch");
  if (T.bearing > 105) add("alarm", "Bearing temperature very high", "Lagertemperatur sehr hoch"); else if (T.bearing > 90) add("warn", "Bearing temperature high", "Lagertemperatur hoch");
  if (e.on && e.op.i1 > 1.08 * m.rated.i1 && e.status !== "starting") add(e.op.i1 > 2 * m.rated.i1 ? "alarm" : "warn", "Current above rated value", "Strom über dem Bemessungswert");
  if (e.on && e.limited) add("warn", "Drive at its current limit", "Umrichter an der Stromgrenze");
  if (e.on && F === "phaseLoss" && e.cfg.starter !== "vfd") add("alarm", "One supply phase missing", "Eine Netzphase fehlt"); if (e.on && F === "imbalance") add("warn", "Supply voltages unequal", "Netzspannungen ungleich");
  if (F === "blockedFan" || F === "fanLoss" || F === "water") add("warn", "Cooling disturbed", "Kühlung gestört");
  return out;
}
export const TRIP: Record<"speed" | "heat" | "current" | "encoder", L10n> = {
  speed: { en: "Stopped: speed limit reached", de: "Gestoppt: Drehzahlgrenze erreicht" }, heat: { en: "Stopped: winding too hot", de: "Gestoppt: Wicklung zu heiß" },
  current: { en: "Stopped: too much current", de: "Gestoppt: zu viel Strom" }, encoder: { en: "Drive stopped: encoder signal lost", de: "Umrichter gestoppt: Drehgebersignal fehlt" },
};
