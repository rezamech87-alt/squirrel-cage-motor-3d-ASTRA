import { useState } from "react";
import { OLD, Plate, RFIELDS, Verdict, alternatives } from "../../data/retrofit";
import { t, tx } from "../../i18n";
import { useUI } from "../../store";
import { PageHead, Seg } from "../kit";
const V: Record<Verdict, [string, string, string, string]> = { same: ["fits", "passt", "#dcefe2", "✓"], adapt: ["needs adapting", "anpassen", "#f6eccf", "~"], no: ["does not fit", "passt nicht", "#f7dcd8", "✕"], ask: ["ask", "nachfragen", "#dbe7ea", "?"] };
let memory: Plate = { ...OLD };
export function Retrofit() {
  useUI((s) => s.lang); const [p, setP] = useState(memory), [i, setI] = useState("1"), A = alternatives(p), a = A.find((x) => x.id === i)!, up = (q: Plate) => { memory = q; setP(q); }, show = (k: string, v: string) => { const o = RFIELDS.find((f) => f.k === k)!.opts?.find((x) => x[0] === v); return o ? t(o[1], o[2]) : v === "none" ? t("none", "keiner") : v || "–"; };
  const res = RFIELDS.map((f) => ({ f, v: f.judge(p[f.k], a.v[f.k]) })), count = (v: Verdict) => res.filter((r) => r.v === v).length, basics = ["power", "voltage", "speed"].every((k) => res.find((r) => r.f.k === k)!.v === "same"), mech = res.some((r) => r.f.mech && r.v !== "same");
  return (
    <div className="stack-lg">
      <PageHead title={t("Replacing an old motor", "Einen alten Motor ersetzen")}>{t("Same power, same voltage, same speed: is that enough? Enter the old nameplate and compare three invented motors.", "Gleiche Leistung, gleiche Spannung, gleiche Drehzahl: Reicht das? Altes Typenschild eingeben und drei erfundene Motoren vergleichen.")}</PageHead>
      <Seg label={t("Alternative", "Alternative")} value={i} onChange={setI} options={A.map((x) => [x.id, x.id + ". " + t(x.en, x.de)])} />
      <p className={"statusbox"} data-tone={count("no") ? "bad" : count("adapt") || count("ask") ? "warn" : "good"}>{count("same")} {t("points fit", "Punkte passen")}, {count("adapt")} {t("need adapting", "brauchen Anpassung")}, {count("no")} {t("do not fit", "passen nicht")}, {count("ask")} {t("open", "offen")}.{basics && mech && " " + t("Power, voltage and speed match, and still the motor cannot simply be swapped.", "Leistung, Spannung und Drehzahl stimmen, trotzdem lässt sich der Motor nicht einfach tauschen.")}</p>
      <div className="scroll"><table className="dense" style={{ minWidth: 780 }}><thead><tr><th>{t("Point", "Punkt")}</th><th>{t("Old motor", "Alter Motor")}</th><th>{t("New motor", "Neuer Motor")}</th><th>{t("Result", "Ergebnis")}</th><th>{t("Why it matters", "Warum es wichtig ist")}</th></tr></thead><tbody>{res.map(({ f, v }) => <tr key={f.k}><th scope="row">{t(f.en, f.de)}{f.unit ? ` (${f.unit === "1/min" ? t("rpm", "1/min") : f.unit})` : ""}</th><td style={{ width: 150 }}>{f.opts ? <select aria-label={t(f.en, f.de)} value={p[f.k]} onChange={(e) => up({ ...p, [f.k]: e.target.value })}>{f.opts.map((o) => <option key={o[0]} value={o[0]}>{t(o[1], o[2])}</option>)}</select> : <input aria-label={t(f.en, f.de)} style={{ width: 130 }} inputMode={f.k === "holes" || f.k === "flange" ? undefined : "decimal"} value={f.k === "flange" && p.flange === "none" ? "" : p[f.k]} placeholder={f.k === "flange" ? t("none", "keiner") : ""} onChange={(e) => up({ ...p, [f.k]: f.k === "holes" || f.k === "flange" ? e.target.value.slice(0, 40) || (f.k === "flange" ? "none" : "") : e.target.value.replace(",", ".").replace(/[^\d.]/g, "").slice(0, 9) })} />}</td><td>{show(f.k, a.v[f.k])}</td><td style={{ background: V[v][2], whiteSpace: "nowrap" }}>{V[v][3]} {t(V[v][0], V[v][1])}</td><td className="note">{tx(f.why)}</td></tr>)}</tbody></table></div>
      <div className="row"><button type="button" className="btn" onClick={() => up({ ...OLD })}>{t("Restore example", "Beispiel zurückholen")}</button></div>
      <p className="warnbox">{t("A comparison for learning, with simple limits. It does not confirm that a motor is a suitable replacement. Certified dimension drawings and the manufacturer decide.", "Ein Vergleich zum Lernen mit einfachen Grenzen. Er bestätigt nicht, dass ein Motor als Ersatz geeignet ist. Verbindliche Maßzeichnungen und der Hersteller entscheiden.")}</p>
    </div>
  );
}
