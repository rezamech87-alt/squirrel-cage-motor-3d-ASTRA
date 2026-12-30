import { num, rpm, t } from "../../i18n";
import { phaseCurrent, Phase } from "../../sim/winding";
import { TAU } from "../../sim/machine";
import { configure, engine, set, shown, useUI } from "../../store";
import { Check, Formula, KV, Slider } from "../kit";
import { LoadControls, PolePicker, RotorResistance, StartStop, StatusBox } from "../MotorPanels";
import { useEffect, useRef } from "react";

const COL = ["var(--phu)", "var(--phv)", "var(--phw)"], W = 460, HH = 60;
const PATHS = [0, 1, 2].map((p) => Array.from({ length: 121 }, (_, i) => `${i ? "L" : "M"}${(i / 120) * W},${(HH + 8 - phaseCurrent(p as Phase, (i / 120) * 2 * TAU) * HH).toFixed(1)}`).join(""));
/** Three phase currents with a marker that runs with the slowed-down picture. */
function Waves() {
  const mark = useRef<SVGGElement>(null);
  useEffect(() => {
    let id = 0;
    const f = () => {
      const wt = ((shown.field * engine.cfg.poles) / 2) % (2 * TAU), g = mark.current;
      if (g) { g.setAttribute("transform", `translate(${(wt / (2 * TAU)) * W},0)`); [0, 1, 2].forEach((p) => g.children[p + 1].setAttribute("cy", String(HH + 8 - phaseCurrent(p as Phase, wt) * HH))); }
      id = requestAnimationFrame(f);
    };
    f(); return () => cancelAnimationFrame(id);
  }, []);
  return (
    <figure className="well lesson"><svg viewBox={`-4 0 ${W + 8} ${2 * HH + 16}`} role="img" aria-label={t("Currents in phases U, V and W, each shifted by 120 degrees", "Ströme in den Phasen U, V und W, jeweils um 120 Grad verschoben")}>
      <line x1={0} x2={W} y1={HH + 8} y2={HH + 8} stroke="var(--line)" />
      {PATHS.map((d, p) => <path key={p} d={d} fill="none" stroke={COL[p]} strokeWidth={2.4} />)}
      <g ref={mark}><line y1={0} y2={2 * HH + 16} stroke="var(--ink)" strokeWidth={1.4} />{COL.map((c) => <circle key={c} r={5} fill={c} stroke="#fff" strokeWidth={1.5} />)}</g>
    </svg><figcaption className="legend"><span><i style={{ background: COL[0] }} />U</span><span><i style={{ background: COL[1] }} />V</span><span><i style={{ background: COL[2] }} />W</span><span>{t("Always 120 electrical degrees apart", "Immer 120 elektrische Grad versetzt")}</span></figcaption></figure>
  );
}
export function FieldLab() {
  const s = useUI(); void s.tick; const c = engine.cfg, o = engine.op, pp = c.poles / 2, adv = s.level === "advanced";
  return (
    <>
      <h1>{t("How a field rotates without moving parts", "Wie sich ein Feld ohne bewegte Teile dreht")}</h1>
      <p>{t("The coils stand still. Only the strength of their currents changes. Because the three currents peak one after the other, the magnetic poles travel around the bore.", "Die Spulen stehen still. Nur die Stärke ihrer Ströme ändert sich. Weil die drei Ströme nacheinander ihr Maximum erreichen, wandern die Magnetpole um die Bohrung.")}</p>
      <Waves />
      <StartStop />
      <PolePicker />
      <p className="note">{t(`${c.poles} poles are ${pp} north and ${pp} south poles, so ${pp} pole ${pp > 1 ? "pairs" : "pair"}. After one full period of the current the field has moved on by one pole pair, here ${num(360 / pp)} degrees.`, `${c.poles} Pole sind ${pp} Nord- und ${pp} Südpole, also ${pp} ${pp > 1 ? "Polpaare" : "Polpaar"}. Nach einer vollen Periode des Stroms ist das Feld um ein Polpaar weiter, hier ${num(360 / pp)} Grad.`)}</p>
      <Slider label={t("Supply frequency", "Netzfrequenz")} unit="Hz" value={c.f} min={5} max={87} onChange={(f) => configure({ f })} />
      <Formula>n<sub>s</sub> = 120 · f / p = 120 · {num(c.f)} / {c.poles} = {num(engine.ns)} {rpm()}</Formula>
      <div className="sec stack"><h2>{t("Why the rotor follows, but never catches up", "Warum der Rotor folgt, aber nie einholt")}</h2>
        <p>{t("The field sweeps past the rotor bars and induces currents in them. These currents are pushed along by the field. If the rotor were as fast as the field, nothing would sweep past the bars: no current, no torque.", "Das Feld streicht an den Rotorstäben vorbei und induziert Ströme. Diese Ströme werden vom Feld mitgezogen. Wäre der Rotor so schnell wie das Feld, würde nichts mehr an den Stäben vorbeistreichen: kein Strom, kein Drehmoment.")}</p>
        <KV rows={[[t("Field speed", "Felddrehzahl"), num(o.ns) + " " + rpm()], [t("Rotor speed", "Rotordrehzahl"), num(engine.n) + " " + rpm()], [t("Difference (slip speed)", "Differenz (Schlupfdrehzahl)"), num(o.ns - engine.n) + " " + rpm()], [t("Slip", "Schlupf"), engine.on ? num(o.s * 100, 1) + " %" : "–"], [t("Frequency in the rotor", "Frequenz im Rotor"), num(o.f2, 1) + " Hz"]]} />
        <LoadControls /><RotorResistance /><StatusBox />
      </div>
      <div className="sec"><h2>{t("Show", "Anzeigen")}</h2>
        <Check label={t("Field lines", "Feldlinien")} on={s.fieldLines} onChange={(v) => set({ fieldLines: v })} />
        <Check label={t("Field direction and poles in the air gap", "Feldrichtung und Pole im Luftspalt")} on={s.fieldVectors} onChange={(v) => set({ fieldVectors: v })} />
        <Check label={t("Currents in the stator slots", "Ströme in den Statornuten")} on={s.slotCurrents} onChange={(v) => set({ slotCurrents: v })} />
        <Check label={t("Induced currents in the rotor", "Induzierte Ströme im Rotor")} on={s.rotorCurrents} onChange={(v) => set({ rotorCurrents: v })} />
        <Check label={t("Forces on the rotor", "Kräfte am Rotor")} on={s.forces} onChange={(v) => set({ forces: v })} />
        <p className="note">{t("Dot: current towards you. Cross: current away from you. Larger circle: more current.", "Punkt: Strom zu dir. Kreuz: Strom von dir weg. Größerer Kreis: mehr Strom.")}</p></div>
      <p className="warnbox">{t("Conceptual picture: only the main wave of the field, in smooth iron without saturation. It is not an electromagnetic finite element result.", "Schematisches Bild: nur die Grundwelle des Feldes, in glattem Eisen ohne Sättigung. Es ist kein Ergebnis einer elektromagnetischen Finite-Elemente-Rechnung.")}</p>
      {adv && <p className="note">{t("The visible field is the resultant field of stator and rotor currents. The rotor currents lag behind the induced voltage by the angle of the rotor impedance", "Das sichtbare Feld ist das resultierende Feld aus Stator- und Rotorströmen. Die Rotorströme eilen der induzierten Spannung um den Winkel der Rotorimpedanz nach")}: {num((o.phi2 * 180) / Math.PI)}°. {t("At standstill this lag is large, which is why a huge starting current gives only moderate torque.", "Im Stillstand ist diese Nacheilung groß; deshalb liefert ein sehr hoher Anlaufstrom nur ein mäßiges Drehmoment.")}</p>}
    </>
  );
}
