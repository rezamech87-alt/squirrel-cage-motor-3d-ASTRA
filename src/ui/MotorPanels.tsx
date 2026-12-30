import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { COMPONENTS, GROUPS, available } from "../data/components";
import { VIEWS, ViewId } from "../data/views";
import { L10n, num, t, tx, useLang } from "../i18n";
import type { LoadKind } from "../sim/engine";
import { POLES } from "../sim/machine";
import { Options, configure, engine, focusPart, run, set, setView, useUI, visible } from "../store";
import { Check, KV, Seg, Slider, Tabs } from "./kit";

const BUTTON = { exterior: ["Motor", "Motor"], long: ["Section", "Schnitt"], trans: ["Cross-section", "Querschnitt"], field: ["Field", "Feld"], exploded: ["Exploded", "Explosion"] } as const;
export function ViewBar() {
  useLang(); useUI((s) => s.revision); const view = useUI((s) => s.view);
  const ids = (Object.keys(VIEWS) as ViewId[]).filter((v) => v !== "sliprings" || engine.cfg.type === "slipring");
  return (
    <div className="overlay">
      <select aria-label={t("View", "Ansicht")} value={view} onChange={(e) => setView(e.target.value as ViewId)}>{ids.map((v) => <option key={v} value={v}>{tx(VIEWS[v].name)}</option>)}</select>
      {(["exterior", "long", "trans", "field", "exploded"] as const).map((v) => <button key={v} type="button" className="btn" aria-pressed={view === v} onClick={() => setView(v)}>{t(BUTTON[v][0], BUTTON[v][1])}</button>)}
    </div>
  );
}
export function Left() {
  useLang(); const [tab, setTab] = useState<"run" | "parts">("run");
  return (
    <aside className="side left stack">
      <Tabs label={t("Motor panel", "Motorbereich")} value={tab} onChange={setTab} options={[["run", t("Operate", "Bedienen")], ["parts", t("Parts", "Teile")]]} />
      {tab === "run" ? <Operate /> : <Parts />}
    </aside>
  );
}
const MESSAGE: Record<string, L10n & { tone: string }> = {
  off: { tone: "", en: "The motor is off. Press Start and watch current and speed.", de: "Der Motor ist aus. Start drücken und Strom und Drehzahl beobachten." },
  coasting: { tone: "", en: "The supply is off. Rotor and load use up their stored motion.", de: "Das Netz ist aus. Rotor und Last verbrauchen ihre Bewegungsenergie." },
  starting: { tone: "warn", en: "Slip is high, so the rotor currents are large. The motor draws a multiple of its rated current.", de: "Der Schlupf ist groß, daher sind die Rotorströme hoch. Der Motor nimmt ein Mehrfaches des Bemessungsstroms auf." },
  running: { tone: "good", en: "The rotor turns slightly slower than the field. That small difference creates the torque.", de: "Der Rotor dreht etwas langsamer als das Feld. Dieser kleine Unterschied erzeugt das Drehmoment." },
  overload: { tone: "warn", en: "The load asks for more than rated torque. Slip and current rise, and the winding heats up. A real motor would soon be switched off by its protection.", de: "Die Last verlangt mehr als das Bemessungsmoment. Schlupf und Strom steigen, die Wicklung wird heiß. Ein echter Motor würde bald vom Schutz abgeschaltet." },
  stalled: { tone: "bad", en: "The load is stronger than the motor. The rotor stands still or crawls while a very high current flows. Within seconds this overheats a real motor.", de: "Die Last ist stärker als der Motor. Der Rotor steht oder schleicht, während ein sehr hoher Strom fließt. Das überhitzt einen echten Motor in Sekunden." },
  held: { tone: "bad", en: "Locked rotor: the field passes the bars at full speed, like a transformer with a short-circuited secondary side.", de: "Blockierter Rotor: Das Feld läuft mit voller Drehzahl an den Stäben vorbei, wie bei einem Transformator mit kurzgeschlossener Sekundärseite." },
  generating: { tone: "good", en: "The load drives the rotor faster than the field. Slip is negative and power flows back into the supply.", de: "Die Last treibt den Rotor schneller als das Feld. Der Schlupf ist negativ, Leistung fließt ins Netz zurück." },
  tripped: { tone: "bad", en: "The pulling load was stronger than the braking torque. The simulator stopped the motor at its maximum permissible speed.", de: "Die ziehende Last war stärker als das Bremsmoment. Der Simulator hat den Motor bei der höchstzulässigen Drehzahl gestoppt." },
};
export const StatusBox = () => { useUI((s) => s.tick >> 1); useLang(); const m = MESSAGE[engine.status]; return <p className="statusbox" data-tone={m.tone}>{tx(m)}</p>; };
export function StartStop() {
  useUI((s) => s.tick >> 1); useLang();
  return <div className="row"><button type="button" className="btn primary" disabled={engine.on} onClick={() => run((e) => e.start())}>{t("Start", "Start")}</button><button type="button" className="btn" disabled={!engine.on} onClick={() => run((e) => e.stop())}>{t("Stop", "Stopp")}</button><Check label={t("Hold the rotor", "Rotor festhalten")} on={engine.held} onChange={(v) => run((e) => e.hold(v))} /></div>;
}
export function LoadControls() {
  useUI((s) => s.revision); useLang(); const adv = useUI((s) => s.level === "advanced"), c = engine.cfg;
  return (
    <>
      <label className="stack" style={{ display: "block" }}><span className="note">{t("Driven load", "Arbeitsmaschine")}</span><br />
        <select value={c.load} onChange={(e) => configure({ load: e.target.value as LoadKind })}>
          <option value="fan">{t("Fan or pump (rises with speed)", "Lüfter oder Pumpe (steigt mit Drehzahl)")}</option>
          <option value="constant">{t("Conveyor (constant torque)", "Förderband (konstantes Moment)")}</option>
          {(adv || c.load === "overhauling") && <option value="overhauling">{t("Lowering load (pulls the shaft)", "Senkende Last (zieht die Welle)")}</option>}
        </select></label>
      <Slider label={t("Load torque", "Lastmoment")} unit="%" value={Math.round(c.level * 100)} min={0} max={adv ? 400 : 200} step={5} onChange={(v) => configure({ level: v / 100 })} />
    </>
  );
}
export const PolePicker = () => { useUI((s) => s.revision); useLang(); return <div><span className="note">{t("Number of poles", "Polzahl")} ({t("pole pairs", "Polpaare")}: {engine.cfg.poles / 2})</span><br /><Seg label={t("Number of poles", "Polzahl")} value={engine.cfg.poles} onChange={(p) => configure({ poles: p })} options={POLES.map((p) => [p as number, p])} /></div>; };
export function RotorResistance() {
  useUI((s) => s.revision); useUI((s) => s.tick >> 1); useLang(); const c = engine.cfg;
  if (c.type !== "slipring") return null;
  return (
    <>
      <Slider label={t("External rotor resistance", "Externer Rotorwiderstand")} unit="× R2" value={c.rExt} min={0} max={12} step={0.5} onChange={(v) => configure({ rExt: v })} />
      <Check label={t("Take it out in steps while starting", "Beim Hochlauf stufenweise abschalten")} on={c.autoR} onChange={(v) => configure({ autoR: v })} />
      <p className="note">{t("Active now", "Jetzt wirksam")}: {num(engine.rExt / engine.machine.r2Run, 1)} × R2</p>
    </>
  );
}
function Operate() {
  useUI((s) => s.revision); const adv = useUI((s) => s.level === "advanced"), c = engine.cfg;
  return (
    <div className="stack">
      <StartStop /><StatusBox />
      <LoadControls /><RotorResistance />
      <div className="sec stack">
        <Slider label={t("Supply frequency", "Netzfrequenz")} unit="Hz" value={c.f} min={5} max={87} onChange={(f) => configure({ f })} />
        <p className="note">{t("An ideal sine supply. Voltage follows the frequency up to 50 Hz and then stays at 400 V.", "Ein ideales Sinusnetz. Die Spannung folgt der Frequenz bis 50 Hz und bleibt dann bei 400 V.")}</p>
        <PolePicker />
      </div>
      {adv && <div className="sec stack">
        <Slider label={t("Voltage", "Spannung")} unit="%" value={Math.round(c.voltage * 100)} min={50} max={110} onChange={(v) => configure({ voltage: v / 100 })} />
        <Slider label={t("Load inertia (× rotor)", "Lastträgheit (× Rotor)")} value={c.inertia} min={0} max={60} onChange={(v) => configure({ inertia: v })} />
      </div>}
      <div className="sec"><Readings /></div>
    </div>
  );
}
export function Readings() {
  useUI((s) => s.tick >> 1); useLang(); const adv = useUI((s) => s.level === "advanced"), o = engine.op, m = engine.machine;
  return <KV rows={[
    [t("Rated power", "Bemessungsleistung"), num(m.pn / 1000, 1) + " kW"], [t("Rated speed", "Bemessungsdrehzahl"), num(m.rated.n) + " " + t("rpm", "1/min")], [t("Rated current", "Bemessungsstrom"), num(m.rated.i1, 1) + " A"], [t("Rated torque", "Bemessungsmoment"), num(m.tn) + " N·m"],
    [t("Power factor", "Leistungsfaktor"), engine.on ? num(o.pf, 2) : "–"], [t("Efficiency", "Wirkungsgrad"), engine.on && o.pin > 0 && engine.power.load > 50 ? num((100 * engine.power.load) / o.pin, 1) + " %" : "–"],
    adv && [t("Rotor frequency", "Rotorfrequenz"), num(o.f2, 1) + " Hz"], adv && [t("Reactive power", "Blindleistung"), num(o.q / 1000, 1) + " kvar"], adv && [t("Apparent power", "Scheinleistung"), num(o.sva / 1000, 1) + " kVA"], adv && [t("Rotor current (referred)", "Rotorstrom (bezogen)"), num(o.i2, 1) + " A"],
  ]} />;
}
const useParts = () => { useUI((s) => s.revision); const o = useUI((s) => s.options); return available(engine.cfg.type, o as unknown as Record<string, boolean>); };
function Parts() {
  const s = useUI(), list = useParts(), [q, setQ] = useState("");
  const toggle = (id: string) => set((u) => (u.only ? { only: u.only.includes(id) ? u.only.filter((x) => x !== id) : [...u.only, id] } : { hidden: u.hidden.includes(id) ? u.hidden.filter((x) => x !== id) : [...u.hidden, id] }));
  const hit = list.filter(([, c]) => (c.name.en + c.name.de).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="stack">
      <input className="field" style={{ width: "100%" }} type="search" aria-label={t("Search parts", "Teile suchen")} placeholder={t("Search parts", "Teile suchen")} value={q} onChange={(e) => setQ(e.target.value)} />
      {(s.only || s.hidden.length > 0) && <button type="button" className="btn" onClick={() => set({ only: null, hidden: [] })}>{t("Show all parts", "Alle Teile zeigen")}</button>}
      {hit.length === 0 && <p className="note">{t("No part matches. Try a shorter word.", "Kein Teil gefunden. Versuche ein kürzeres Wort.")}</p>}
      {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => {
        const items = hit.filter(([, c]) => c.group === g);
        return items.length > 0 && (
          <details className="group" key={g} open><summary>{tx(GROUPS[g])}</summary>
            <ul className="tree">{items.map(([id, c]) => { const on = visible(s, id); return (
              <li key={id} data-off={!on}><button type="button" aria-current={s.selected === id} onClick={() => focusPart(id)}>{tx(c.name)}</button>
                <button type="button" className="eye" aria-pressed={on} aria-label={(on ? t("Hide", "Ausblenden") : t("Show", "Einblenden")) + ": " + tx(c.name)} onClick={() => toggle(id)}>{on ? <Eye size={16} /> : <EyeOff size={16} />}</button></li>); })}</ul>
          </details>);
      })}
    </div>
  );
}
export function Right() {
  const s = useUI(), c = s.selected ? COMPONENTS[s.selected] : null, id = s.selected, adv = s.level === "advanced";
  const only = !!id && s.only?.length === 1 && s.only[0] === id, slip = engine.cfg.type === "slipring";
  const opts: [keyof Options, string][] = [["flange", t("Mounting flange", "Befestigungsflansch")], ...(slip ? [] : [["encoder", t("Encoder", "Drehgeber")] as [keyof Options, string]]), ["heater", t("Space heater", "Stillstandsheizung")], ["insulated", t("Insulated bearing", "Isoliertes Lager")], ["grease", t("Grease connections", "Schmieranschlüsse")]];
  return (
    <aside className="side right stack">
      {c && id ? (
        <section className="stack" aria-live="polite">
          <h2>{tx(c.name)}</h2><p>{tx(c.what)}</p>
          {adv ? <p>{tx(c.more)}</p> : <details><summary style={{ cursor: "pointer", fontWeight: 600 }}>{t("Learn more", "Mehr erfahren")}</summary><p style={{ marginTop: 6 }}>{tx(c.more)}</p></details>}
          <div className="row">
            <button type="button" className="btn" aria-pressed={only} onClick={() => set({ only: only ? null : [id], hidden: [] })}>{only ? t("Show all", "Alle zeigen") : t("Show only this", "Nur dieses zeigen")}</button>
            <button type="button" className="btn" onClick={() => set((u) => ({ selected: null, ...(u.only ? { only: u.only.filter((x) => x !== id) } : { hidden: [...u.hidden, id] }) }))}>{t("Hide", "Ausblenden")}</button>
            <button type="button" className="btn" onClick={() => focusPart(id)}>{t("Zoom in", "Heranzoomen")}</button>
          </div>
        </section>
      ) : <section className="stack"><h2>{t("Selected part", "Ausgewähltes Teil")}</h2><p className="note">{t("Click a part of the motor or choose one from the parts list to see what it does.", "Klicke auf ein Teil des Motors oder wähle eines aus der Teileliste, um seine Funktion zu sehen.")}</p></section>}
      {(s.only || s.hidden.length > 0) && <button type="button" className="btn" onClick={() => set({ only: null, hidden: [] })}>{t("Show all parts", "Alle Teile zeigen")}</button>}
      <section className="stack sec">
        <h2>{t("View", "Ansicht")}</h2>
        <Slider label={t("Housing visibility", "Sichtbarkeit Gehäuse")} unit="%" value={Math.round(s.frame * 100)} min={0} max={100} step={5} onChange={(v) => set({ frame: v / 100 })} />
        <Slider label={t("Pull apart", "Auseinanderziehen")} unit="%" value={Math.round(s.explode * 100)} min={0} max={100} step={2} onChange={(v) => set({ explode: v / 100 })} />
        <Check label={t("Cut the motor open", "Motor aufschneiden")} on={s.section.on} onChange={(on) => set({ section: { ...s.section, on } })} />
        {s.section.on && <>
          <Seg label={t("Cutting direction", "Schnittrichtung")} value={s.section.axis} onChange={(axis) => set({ section: { ...s.section, axis, pos: axis === "z" ? 0.2 : 0, rotor: axis === "z" } })} options={[["x", t("lengthwise", "längs")], ["z", t("crosswise", "quer")]]} />
          <Slider label={t("Cut position", "Schnittlage")} unit="mm" value={Math.round(s.section.pos * 100)} min={s.section.axis === "x" ? -120 : -280} max={s.section.axis === "x" ? 150 : 280} onChange={(v) => set({ section: { ...s.section, pos: v / 100 } })} />
          <Check label={t("Cut the rotor too", "Rotor mitschneiden")} on={s.section.rotor} onChange={(rotor) => set({ section: { ...s.section, rotor } })} />
        </>}
        <Check label={t("Labels", "Beschriftung")} on={s.labels} onChange={(labels) => set({ labels })} />
        <Check label={t("Cooling air", "Kühlluft")} on={s.air} onChange={(air) => set({ air })} />
      </section>
      <section className="stack sec"><h2>{t("Options", "Optionen")}</h2><div>{opts.map(([k, n]) => <Check key={k} label={n} on={s.options[k]} onChange={(v) => set((u) => ({ options: { ...u.options, [k]: v } }))} />)}</div></section>
      <Check label={t("Simpler graphics for slow computers", "Einfachere Grafik für langsame Rechner")} on={s.quality === "low"} onChange={(v) => set({ quality: v ? "low" : "high" })} />
    </aside>
  );
}
