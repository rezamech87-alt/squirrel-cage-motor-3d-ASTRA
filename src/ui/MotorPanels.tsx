import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { COMPONENTS, GROUPS } from "../data/components";
import { POWERS, VARIANTS, VOLTS, Mount, VariantId, compat, valid, volt } from "../data/variants";
import { VIEWS, ViewId } from "../data/views";
import { L10n, num, t, tx, useLang } from "../i18n";
import { Starter, maxFrequency, ydAllowed } from "../sim/engine";
import type { LoadKind } from "../sim/loads";
import { CageKind, POLES } from "../sim/machine";
import { Options, configure, engine, focusPart, parts as listParts, resetAll, run, set, setVariant, setView, useUI, visible } from "../store";
import { Check, KV, Seg, Slider, Tabs } from "./kit";
import { go } from "./nav";

const BUTTON = { exterior: ["Motor", "Motor"], long: ["Section", "Schnitt"], trans: ["Cross-section", "Querschnitt"], exploded: ["Exploded", "Explosion"], rotorparts: ["Rotor parts", "Rotorteile"], torque: ["Torque", "Drehmoment"] } as const;
export function ViewBar() {
  useLang(); const view = useUI((s) => s.view);
  return (
    <div className="overlay">
      <select aria-label={t("View", "Ansicht")} value={view} onChange={(e) => setView(e.target.value as ViewId)}>{(Object.keys(VIEWS) as ViewId[]).map((v) => <option key={v} value={v}>{tx(VIEWS[v].name)}</option>)}</select>
      {(Object.keys(BUTTON) as (keyof typeof BUTTON)[]).map((v) => <button key={v} type="button" className="btn wide-only" aria-pressed={view === v} onClick={() => setView(v)}>{t(BUTTON[v][0], BUTTON[v][1])}</button>)}
    </div>
  );
}
export function Left() {
  useLang(); const [tab, setTab] = useState<"run" | "config" | "parts">("run");
  return (
    <aside className="side left stack">
      <Tabs label={t("Motor panel", "Motorbereich")} value={tab} onChange={setTab} options={[["run", t("Operate", "Bedienen")], ["config", t("Configure", "Einrichten")], ["parts", t("Parts", "Teile")]]} />
      {tab === "run" ? <Operate /> : tab === "config" ? <Configure /> : <Parts />}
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
  tripped: { tone: "bad", en: "The simulator switched the motor off because a limit was reached. Look at the alarm for the reason.", de: "Der Simulator hat den Motor abgeschaltet, weil eine Grenze erreicht wurde. Der Alarm nennt den Grund." },
};
export const StatusBox = () => { useUI((s) => s.tick >> 1); useLang(); const m = MESSAGE[engine.status]; return <p className="statusbox" data-tone={m.tone}>{tx(m)}</p>; };
export function StartStop() {
  useUI((s) => s.tick >> 1); useLang();
  return <div className="row"><button type="button" className="btn primary" disabled={engine.on} onClick={() => run((e) => e.start())}>{t("Start", "Start")}</button><button type="button" className="btn" disabled={!engine.on} onClick={() => run((e) => e.stop())}>{t("Stop", "Stopp")}</button><Check label={t("Hold the rotor", "Rotor festhalten")} on={engine.held} onChange={(v) => run((e) => e.hold(v))} /></div>;
}
export const LOAD_NAMES: Record<LoadKind, L10n> = {
  pump: { en: "Centrifugal pump", de: "Kreiselpumpe" }, fan: { en: "Fan with heavy impeller", de: "Lüfter mit schwerem Laufrad" }, conveyor: { en: "Belt conveyor", de: "Förderband" }, crusher: { en: "Crusher", de: "Brecher" }, mixer: { en: "Mixer", de: "Mischer" },
  compressor: { en: "Compressor", de: "Verdichter" }, hoist: { en: "Hoist, lifting", de: "Hubwerk, heben" }, winder: { en: "Winder (constant power)", de: "Wickler (konstante Leistung)" }, overhauling: { en: "Load that pulls the shaft", de: "Last, die die Welle zieht" },
};
export const Select = <T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string, boolean?][]; onChange: (v: T) => void }) => (
  <label className="pick"><span className="note">{label}</span><select value={value} onChange={(e) => { const o = options.find((o) => String(o[0]) === e.target.value); if (o) onChange(o[0]); }}>{options.map(([v, n, off]) => <option key={v} value={v} disabled={off}>{n}</option>)}</select></label>
);
export function LoadControls() {
  useUI((s) => s.revision); useLang(); const adv = useUI((s) => s.level === "advanced"), c = engine.cfg;
  return (
    <>
      <Select label={t("Driven load", "Arbeitsmaschine")} value={c.load} onChange={(load) => configure({ load })} options={(Object.keys(LOAD_NAMES) as LoadKind[]).filter((k) => adv || k !== "overhauling" || c.load === k).map((k) => [k, tx(LOAD_NAMES[k])])} />
      <Slider label={t("Load torque", "Lastmoment")} unit="%" value={Math.round(c.level * 100)} min={0} max={adv ? 400 : 200} step={5} onChange={(v) => configure({ level: v / 100 })} />
    </>
  );
}
export const PolePicker = () => { useUI((s) => s.revision); useLang(); return <div><span className="note">{t("Number of poles", "Polzahl")} ({t("pole pairs", "Polpaare")}: {engine.cfg.poles / 2})</span><br /><Seg label={t("Number of poles", "Polzahl")} value={engine.cfg.poles} onChange={(p) => configure({ poles: p })} options={POLES.map((p) => [p as number, p])} /></div>; };
export const STARTERS: Record<Starter, L10n> = { dol: { en: "Direct-on-line", de: "Direktstart" }, yd: { en: "Star-delta", de: "Stern-Dreieck" }, soft: { en: "Soft starter", de: "Softstarter" }, vfd: { en: "Frequency converter", de: "Frequenzumrichter" } };
export const StarterPicker = () => { useUI((s) => s.revision); useLang(); return <Select label={t("Starting method", "Startverfahren")} value={engine.cfg.starter} onChange={(starter) => configure({ starter })} options={(Object.keys(STARTERS) as Starter[]).map((k) => [k, tx(STARTERS[k]) + (k === "yd" && !ydAllowed(engine.cfg) ? " " + t("(low voltage only)", "(nur Niederspannung)") : ""), k === "yd" && !ydAllowed(engine.cfg)])} />; };
export function SupplyControls() {
  useUI((s) => s.revision); useLang(); const c = engine.cfg;
  return c.starter === "vfd" ? <Slider label={t("Converter frequency", "Umrichterfrequenz")} unit="Hz" value={c.f} min={5} max={maxFrequency(engine.machine)} onChange={(f) => configure({ f })} />
    : <div><span className="note">{t("Grid frequency", "Netzfrequenz")}</span><br /><Seg label={t("Grid frequency", "Netzfrequenz")} value={c.mains} onChange={(mains) => configure({ mains })} options={[[50, "50 Hz"], [60, "60 Hz"]]} /></div>;
}
function Operate() {
  useUI((s) => s.revision); const adv = useUI((s) => s.level === "advanced"), heat = useUI((s) => s.heat), c = engine.cfg;
  return (
    <div className="stack">
      <StartStop /><StatusBox />
      <StarterPicker /><SupplyControls /><LoadControls />
      {adv && <Slider label={t("Load inertia", "Lastträgheit")} unit="×" value={c.inertia} min={0} max={5} step={0.1} onChange={(v) => configure({ inertia: v })} />}
      <Select label={t("Heating runs faster than time", "Erwärmung läuft schneller als die Zeit")} value={heat} onChange={(v) => set({ heat: v })} options={[1, 60, 600].map((v) => [v, v === 1 ? t("real time", "Echtzeit") : num(v) + " ×"])} />
      <button type="button" className="btn" onClick={resetAll}>{t("Reset", "Zurücksetzen")}</button>
      {c.fault && <button type="button" className="btn warn" aria-pressed onClick={() => configure({ fault: null })}>{t("Remove the simulated fault", "Simulierten Fehler entfernen")}</button>}
    </div>
  );
}
export const CAGES: Record<CageKind, L10n> = { aluminium: { en: "Cast aluminium", de: "Aluminium, gegossen" }, copper: { en: "Copper bars", de: "Kupferstäbe" }, deepbar: { en: "Deep bars", de: "Hochstäbe" }, double: { en: "Double cage", de: "Doppelkäfig" } };
export function VariantPicker() {
  useUI((s) => s.revision); useLang(); const v = useUI((s) => s.variant);
  return <Select label={t("Motor type", "Motorart")} value={v} onChange={(x) => setVariant(x)} options={(Object.keys(VARIANTS) as VariantId[]).map((k) => [k, k + ": " + tx(VARIANTS[k].name)])} />;
}
function Configure() {
  useUI((s) => s.revision); useLang(); const v = useUI((s) => s.variant), mount = useUI((s) => s.mount), c = engine.cfg, V = VARIANTS[v], issues = compat(v, c, mount);
  const near = (u: number) => POWERS.filter((k) => valid(v, u, k)).sort((a, b) => Math.abs(a - c.pn / 1000) - Math.abs(b - c.pn / 1000))[0];
  return (
    <div className="stack">
      <VariantPicker />
      <Select label={t("Rated voltage", "Bemessungsspannung")} value={c.un} onChange={(un) => configure({ un, pn: near(un) * 1000 })} options={VOLTS.map((u) => [u, volt(u).replace(".", t(".", ",")), !V.volts.includes(u)])} />
      <Select label={t("Rated power", "Bemessungsleistung")} value={c.pn / 1000} onChange={(k) => configure({ pn: k * 1000 })} options={POWERS.map((k) => [k, num(k, k % 1 ? 1 : 0) + " kW", !valid(v, c.un, k)])} />
      <PolePicker />
      <Select label={t("Rotor cage", "Rotorkäfig")} value={c.cage} onChange={(cage) => configure({ cage })} options={(Object.keys(CAGES) as CageKind[]).map((k) => [k, tx(CAGES[k])])} />
      <Select label={t("Mounting", "Bauform")} value={mount} onChange={(m) => { set({ mount: m }); setView("exterior"); }} options={(["B3", "B5", "B35", "V1"] as Mount[]).map((m) => [m, "IM " + m, !V.mounts.includes(m)])} />
      <StarterPicker />
      <KV rows={[[t("Cooling", "Kühlung"), V.ic], [t("Protection", "Schutzart"), V.ip]]} />
      {issues.map((i) => <p key={i.text.en} className={i.hard ? "errbox" : "warnbox"}>{tx(i.text)}</p>)}
      <p className="note">{t("Greyed-out values do not fit this construction. The rules are simplified for teaching and are no product range. The 3D model keeps one size.", "Graue Werte passen nicht zu dieser Bauweise. Die Regeln sind für das Lernen vereinfacht und kein Lieferprogramm. Das 3D-Modell behält eine Größe.")}</p>
      <button type="button" className="btn" onClick={() => go("nameplate")}>{t("Open the nameplate", "Typenschild öffnen")}</button>
    </div>
  );
}
export function Readings() {
  useUI((s) => s.tick >> 1); useLang(); const adv = useUI((s) => s.level === "advanced"), o = engine.op, m = engine.machine, T = engine.thermal;
  return <KV rows={[
    [t("Rated power", "Bemessungsleistung"), num(m.pn / 1000, m.pn % 1000 ? 1 : 0) + " kW"], [t("Rated voltage", "Bemessungsspannung"), num(m.un) + " V"], [t("Rated speed", "Bemessungsdrehzahl"), num(m.rated.n) + " " + t("rpm", "1/min")], [t("Rated current", "Bemessungsstrom"), num(m.rated.i1, 1) + " A"], [t("Rated torque", "Bemessungsmoment"), num(m.tn) + " N·m"],
    [t("Power factor now", "Leistungsfaktor jetzt"), engine.on ? num(o.pf, 2) : "–"], [t("Efficiency now", "Wirkungsgrad jetzt"), engine.on && engine.efficiency ? num(100 * engine.efficiency, 1) + " %" : "–"], [t("Winding", "Wicklung"), num(T.wind) + " °C"], [t("Bearing", "Lager"), num(T.bearing) + " °C"],
    adv && [t("Rotor frequency", "Rotorfrequenz"), num(o.f2, 2) + " Hz"], adv && [t("Reactive power", "Blindleistung"), num(o.q / 1000, 1) + " kvar"], adv && [t("Apparent power", "Scheinleistung"), num(o.sva / 1000, 1) + " kVA"], adv && [t("Rotor current (referred)", "Rotorstrom (bezogen)"), num(o.i2, 1) + " A"],
  ]} />;
}
const useParts = () => { useUI((s) => s.revision); return listParts(useUI()); };
function Parts() {
  const s = useUI(), list = useParts(), [q, setQ] = useState("");
  const toggle = (id: string) => set((u) => (u.only ? { only: u.only.includes(id) ? u.only.filter((x) => x !== id) : [...u.only, id] } : { hidden: u.hidden.includes(id) ? u.hidden.filter((x) => x !== id) : [...u.hidden, id] }));
  const hit = list.filter(([, c]) => (c.name.en + c.name.de).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="stack">
      <input className="field" style={{ width: "100%" }} type="search" aria-label={t("Search parts", "Teile suchen")} placeholder={t("Search parts", "Teile suchen")} value={q} onChange={(e) => setQ(e.target.value)} />
      {(s.only || s.hidden.length > 0) && <button type="button" className="btn" onClick={() => set({ only: null, hidden: [] })}>{t("Show all parts", "Alle Teile zeigen")}</button>}
      {hit.length === 0 && <p className="note">{t("No part matches. Try a shorter word.", "Kein Teil gefunden. Versuchen Sie ein kürzeres Wort.")}</p>}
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
  const only = !!id && s.only?.length === 1 && s.only[0] === id;
  const opts: [keyof Options, string][] = [["encoder", t("Encoder", "Drehgeber")], ["heater", t("Space heater", "Stillstandsheizung")], ["insulated", t("Insulated bearing", "Isoliertes Lager")], ["groundBrush", t("Shaft grounding brush", "Wellenerdungsbürste")], ["grease", t("Grease connections", "Schmieranschlüsse")], ["skew", t("Skewed rotor bars", "Geschrägte Rotorstäbe")]];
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
      ) : <section className="stack"><h2>{t("Selected part", "Ausgewähltes Teil")}</h2><p className="note">{t("Click a part of the motor or choose one from the parts list to see what it does.", "Klicken Sie auf ein Teil des Motors oder wählen Sie eines aus der Teileliste, um seine Funktion zu sehen.")}</p></section>}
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
        <Check label={t("Coolant flow", "Kühlströmung")} on={s.air} onChange={(air) => set({ air })} />
        <Check label={t("Colour the three phases", "Drei Phasen einfärben")} on={s.phases} onChange={(phases) => set({ phases })} />
      </section>
      <section className="sec stack"><h2>{t("Motor data", "Motordaten")}</h2><Readings /></section>
      <section className="stack sec"><h2>{t("Options", "Optionen")}</h2><div>{opts.map(([k, n]) => <Check key={k} label={n} on={s.options[k]} onChange={(v) => set((u) => ({ options: { ...u.options, [k]: v } }))} />)}</div></section>
      <section className="stack sec"><h2>{t("Graphics quality", "Grafikqualität")}</h2><Seg label={t("Graphics quality", "Grafikqualität")} value={s.quality} onChange={(quality) => set({ quality, slowPc: false })} options={[["auto", t("Automatic", "Automatisch")], ["high", t("High", "Hoch")], ["low", t("Simple", "Einfach")]]} />{s.quality === "auto" && <p className="note">{s.slowPc ? t("Simple graphics are on, because this computer was too slow for shadows.", "Die einfache Grafik ist aktiv, weil dieser Rechner für Schatten zu langsam war.") : t("Switches to simple graphics when the picture gets slow.", "Schaltet auf einfache Grafik um, wenn das Bild langsam wird.")}</p>}</section>
    </aside>
  );
}
