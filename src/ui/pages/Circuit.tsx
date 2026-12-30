import { useState } from "react";
import { num, rpm, t } from "../../i18n";
import { FN, solve } from "../../sim/machine";
import { engine, useUI } from "../../store";
import { Check, Formula, KV, PageHead, Slider } from "../kit";

/** Per-phase circuit with the values of the current motor. */
export function Circuit() {
  useUI((s) => s.revision); useUI((s) => s.tick >> 1); const [follow, setFollow] = useState(true), [sl, setS] = useState(3), m = engine.machine;
  const s = follow && engine.on ? engine.op.s : sl / 100, f = follow && engine.on ? engine.f : FN, u = follow && engine.on ? engine.supply.u : m.un, ns = (120 * f) / m.poles, o = solve(m, { u, f }, ns * (1 - s)), k = f / FN;
  const d = Math.min(1, Math.sqrt(o.f2 / FN) * Math.min(1, o.f2 / 8)), r2 = m.r2Run + (m.r2Lock - m.r2Run) * d, x2 = (m.x2Run + (m.x2Lock - m.x2Run) * d) * k, inf = Math.abs(s) < 1e-6, dg = m.r1 > 1 ? 2 : 3, W = (i: number) => Math.min(9, 1.5 + (i / m.rated.i1) * 2.2);
  const R = (x: number, y: number, n: string, v: string, w = 74, h = 22) => <g><rect x={x} y={y - h / 2} width={w} height={h} fill="#fff" stroke="#1f282d" strokeWidth={2} /><text x={x + w / 2} y={y - 18} textAnchor="middle" fontSize={15} fontWeight={600}>{n}</text><text x={x + w / 2} y={y + 30} textAnchor="middle" fontSize={14}>{v}</text></g>;
  const X = (x: number, y: number, n: string, v: string) => <g><path d={`M${x},${y} ${[0, 1, 2, 3].map((i) => `a9,11 0 0 1 18,0`).join(" ")}`} fill="none" stroke="#1f282d" strokeWidth={2.4} /><text x={x + 36} y={y - 18} textAnchor="middle" fontSize={15} fontWeight={600}>{n}</text><text x={x + 36} y={y + 30} textAnchor="middle" fontSize={14}>{v}</text></g>;
  return (
    <>
      <PageHead title={t("The motor as an electrical circuit", "Der Motor als elektrischer Stromkreis")}>{t("One phase of the motor behaves like a transformer whose secondary side is short-circuited and turning. This small circuit calculates current, torque and losses in the whole simulator.", "Eine Phase des Motors verhält sich wie ein Transformator mit kurzgeschlossener, drehender Sekundärseite. Dieser kleine Stromkreis berechnet Strom, Drehmoment und Verluste im ganzen Simulator.")}</PageHead>
      <div className="well lesson" style={{ overflowX: "auto" }}><svg viewBox="0 0 860 290" role="img" aria-label={t("Equivalent circuit of one phase", "Ersatzschaltbild eines Strangs")} style={{ minWidth: 640 }}>
        <g fill="none" stroke="#1f282d" strokeWidth={2}><path d="M40,70 H90 M164,70 H210 M282,70 H590 M662,70 H790 V120 M790,194 V240 H40" /><path d="M380,70 V110 M380,184 V240 M490,70 V118 M490,190 V240" /></g>
        <g fill="none" stroke="#e0a800" className="flow"><path d="M40,70 H90 M164,70 H210 M282,70 H380" strokeWidth={W(o.i1)} /><path d="M490,70 V118 M490,190 V240" strokeWidth={W(o.im)} /><path d="M490,70 H590 M662,70 H790 V120 M790,194 V240 H490" strokeWidth={W(o.i2)} /></g>
        {R(90, 70, "R1", num(m.r1, dg) + " Ω")}{X(210, 70, "X1", num(m.x1 * k, dg) + " Ω")}{X(590, 70, "X2'", num(x2, dg) + " Ω")}
        <rect x={369} y={110} width={22} height={74} fill="#fff" stroke="#1f282d" strokeWidth={2} /><text x={362} y={142} textAnchor="end" fontSize={15} fontWeight={600}>Rfe</text><text x={362} y={161} textAnchor="end" fontSize={14}>{num(m.rfe)} Ω</text>
        <path d="M490,118 a11,9 0 0 1 0,18 a11,9 0 0 1 0,18 a11,9 0 0 1 0,18 a11,9 0 0 1 0,18" fill="none" stroke="#1f282d" strokeWidth={2.4} /><text x={512} y={150} fontSize={15} fontWeight={600}>Xm</text><text x={512} y={169} fontSize={14}>{num(m.xm * k, 1)} Ω</text>
        <rect x={779} y={120} width={22} height={74} fill="#f6d9c4" stroke="#d9691a" strokeWidth={2} /><text x={768} y={150} textAnchor="end" fontSize={15} fontWeight={600}>R2' / s</text><text x={768} y={169} textAnchor="end" fontSize={14}>{inf ? t("open circuit", "offen") : num(r2 / s, 2) + " Ω"}</text>
        <circle cx={40} cy={70} r={5} /><circle cx={40} cy={240} r={5} /><text x={26} y={160} fontSize={15}>{num(u / Math.sqrt(3))} V</text>
        <text x={100} y={118} fontSize={15} fill="#8a6500">I1 = {num(o.i1, 1)} A</text><text x={560} y={136} fontSize={15}>Im = {num(o.im, 1)} A</text><text x={600} y={224} fontSize={15}>I2' = {num(o.i2, 1)} A</text><text x={430} y={270} fontSize={14}>{t("Yellow width shows the current", "Gelbe Breite zeigt den Strom")}</text>
      </svg></div>
      <div className="cols" style={{ marginTop: 18 }}>
        <section className="stack"><h2>{t("Change the slip", "Schlupf ändern")}</h2>
          <Check label={t("Follow the running motor", "Dem laufenden Motor folgen")} on={follow} onChange={setFollow} />
          {!(follow && engine.on) && <Slider label={t("Slip", "Schlupf")} unit="%" value={sl} min={-20} max={100} step={0.5} onChange={setS} />}
          <div className="row">{[[100, "Standstill", "Stillstand"], [m.rated.s * 100, "Rated", "Bemessung"], [0, "Synchronous", "Synchron"], [-5, "Generating", "Generator"]].map(([v, en, de]) => <button key={en} type="button" className="btn" onClick={() => { setFollow(false); setS(v as number); }}>{t(en as string, de as string)}</button>)}</div>
          <KV rows={[[t("Speed", "Drehzahl"), num(o.n) + " " + rpm()], [t("Torque", "Drehmoment"), num(o.t) + " N·m"], [t("Power factor", "Leistungsfaktor"), num(o.pf, 2)], [t("Rotor frequency", "Rotorfrequenz"), num(o.f2, 1) + " Hz"], [t("Air-gap power", "Luftspaltleistung"), num(o.pag / 1000, 2) + " kW"], [t("Rotor heat", "Rotorwärme"), num(o.pcu2 / 1000, 2) + " kW"], [t("Mechanical", "Mechanisch"), num(o.pconv / 1000, 2) + " kW"]]} />
          {inf && <p className="warnbox">{t("At exactly synchronous speed R2'/s becomes infinite: the rotor branch is open, no current flows and there is no induction torque. The program uses s/R2' instead, so nothing is divided by zero.", "Genau bei Synchrondrehzahl wird R2'/s unendlich: Der Rotorzweig ist offen, es fließt kein Strom und es gibt kein asynchrones Drehmoment. Das Programm rechnet mit s/R2', so wird nie durch null geteilt.")}</p>}
        </section>
        <section className="stack"><h2>{t("What each element means", "Was jedes Element bedeutet")}</h2>
          <KV rows={[["R1", t("resistance of the stator winding", "Widerstand der Statorwicklung")], ["X1, X2'", t("field that misses the other side", "Feld, das die andere Seite verfehlt")], ["Xm", t("main field across the air gap", "Hauptfeld über den Luftspalt")], ["Rfe", t("losses in the steel sheets", "Verluste in den Blechen")], ["R2' / s", t("rotor heat plus mechanical power", "Rotorwärme plus mechanische Leistung")]]} />
          <Formula>P<sub>δ</sub> = 3 · I2'² · R2' / s &nbsp; T = P<sub>δ</sub> / ω<sub>s</sub></Formula>
          <p className="note">{t("The dash means: rotor values converted to the stator side, as with a transformer. R2' rises towards standstill because the current is pushed to the top of the bars.", "Der Strich bedeutet: Rotorwerte auf die Statorseite umgerechnet, wie beim Transformator. R2' steigt zum Stillstand hin, weil der Strom zur Oberkante der Stäbe gedrängt wird.")}</p></section>
        <section className="stack"><h2>{t("Four different things", "Vier verschiedene Dinge")}</h2>
          <KV rows={[[t("Real motor", "Echter Motor"), t("copper, steel, heat, wear", "Kupfer, Stahl, Wärme, Verschleiß")], [t("Equivalent circuit", "Ersatzschaltbild"), t("steady values, used here", "stationäre Werte, hier genutzt")], [t("Dynamic model", "Dynamisches Modell"), t("also switching transients", "auch Ausgleichsvorgänge")], [t("Finite elements", "Finite Elemente"), t("field in every point", "Feld in jedem Punkt")]]} />
          <p className="note">{t("The circuit answers questions about current, torque and losses in steady running. Current peaks in the first milliseconds after switching on are higher and need a dynamic model.", "Das Schaltbild beantwortet Fragen zu Strom, Drehmoment und Verlusten im stationären Betrieb. Stromspitzen in den ersten Millisekunden nach dem Einschalten sind höher und brauchen ein dynamisches Modell.")}</p></section>
      </div>
    </>
  );
}
