import { Activity, Maximize, Pause, Play, RotateCcw } from "lucide-react";
import { lazy, Suspense, useEffect } from "react";
import { POWERS, VARIANTS, VOLTS, VariantId, valid, volt } from "../data/variants";
import { VIEWS } from "../data/views";
import { num, rpm, t, tx, useLang } from "../i18n";
import { alarms } from "../sim/alarms";
import { Starter, ydAllowed } from "../sim/engine";
import { Page, configure, engine, frame, resetAll, sample, set, setVariant, useUI } from "../store";
import { Chain, STATUS, TONE } from "./Chain";
import { Seg } from "./kit";
import { Live } from "./Live";
import { Search } from "./Search";
import { NAV, go } from "./nav";
import { Left, Right, STARTERS, ViewBar } from "./MotorPanels";
const Viewport = lazy(() => import("../scene/Viewport"));
const page = (f: () => Promise<Record<string, React.ComponentType>>, name: string) => lazy(() => f().then((m) => ({ default: m[name] })));
const CONTENT: Partial<Record<Page, React.ComponentType>> = {
  electricity: page(() => import("./pages/Electricity") as never, "Electricity"), field: page(() => import("./pages/FieldLab") as never, "FieldLab"), speed: page(() => import("./pages/Speed") as never, "SpeedPage"),
  starting: page(() => import("./pages/Starting") as never, "Starting"), vfd: page(() => import("./pages/Vfd") as never, "Vfd"), mv: page(() => import("./pages/Mv") as never, "Mv"),
  cooling: page(() => import("./pages/Cooling") as never, "Cooling"), insulation: page(() => import("./pages/Insulation") as never, "Insulation"), bearings: page(() => import("./pages/Bearings") as never, "Bearings"), protection: page(() => import("./pages/Protection") as never, "Protection"), design: page(() => import("./pages/Design") as never, "Design"), energy: page(() => import("./pages/Energy") as never, "Energy"), 
  nameplate: page(() => import("./pages/Nameplate") as never, "Nameplate"), selection: page(() => import("./pages/Selection") as never, "Selection"), retrofit: page(() => import("./pages/Retrofit") as never, "Retrofit"), calculators: page(() => import("./pages/Calculators") as never, "Calculators"), 
  faults: page(() => import("./pages/Faults") as never, "Faults"), monitoring: page(() => import("./pages/Monitoring") as never, "Monitoring"), testbench: page(() => import("./pages/Testbench") as never, "Testbench"), 
  curve: page(() => import("./pages/Curve") as never, "Curve"), circuit: page(() => import("./pages/Circuit") as never, "Circuit"), about: page(() => import("./pages/About") as never, "About"), academy: page(() => import("./pages/Academy") as never, "Academy"),
};
const SPLIT: Page[] = ["field", "curve", "cooling", "bearings", "faults", "testbench", "academy"];

export function App() {
  const lang = useLang(), p = useUI((s) => s.page), playing = useUI((s) => s.playing), slow = useUI((s) => s.slow), level = useUI((s) => s.level), live = useUI((s) => s.live), variant = useUI((s) => s.variant);
  useUI((s) => s.revision); useUI((s) => s.tick >> 2);
  useEffect(() => {
    let last = performance.now(), acc = 0, id = 0;
    const loop = (now: number) => { const dt = (now - last) / 1000; last = now; frame(dt); acc += dt; if (acc > 0.1) { acc = 0; sample(); set((s) => ({ tick: s.tick + 1 })); } id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id);
  }, []);
  const layout = p === "motor" ? "scene" : SPLIT.includes(p) ? "split" : "page", st = engine.status, C = CONTENT[p], area = NAV.find((a) => a.pages.some((q) => q[0] === p))!, c = engine.cfg, V = VARIANTS[variant], bad = alarms(engine).length;
  const near = (u: number) => POWERS.filter((k) => valid(variant, u, k)).sort((a, b) => Math.abs(a - c.pn / 1000) - Math.abs(b - c.pn / 1000))[0] * 1000;
  const wait = <p className="note">{t("Loading", "Wird geladen")}</p>;
  return (
    <div className="app">
      <header className="top on-dark">
        <span className="brand">Squirrel-Cage Motor Engineering Simulator</span>
        <select aria-label={t("Motor type", "Motorart")} title={tx(V.name)} value={variant} onChange={(e) => setVariant(e.target.value as VariantId)}>{(Object.keys(VARIANTS) as VariantId[]).map((k) => <option key={k} value={k}>{k}: {tx(VARIANTS[k].short)}</option>)}</select>
        <select aria-label={t("Voltage", "Spannung")} value={c.un} onChange={(e) => configure({ un: +e.target.value, pn: near(+e.target.value) })}>{VOLTS.map((u) => <option key={u} value={u} disabled={!V.volts.includes(u)}>{volt(u).replace(".", t(".", ","))}</option>)}</select>
        <select aria-label={t("Starting method", "Startverfahren")} value={c.starter} onChange={(e) => configure({ starter: e.target.value as Starter })}>{(Object.keys(STARTERS) as Starter[]).map((k) => <option key={k} value={k} disabled={k === "yd" && !ydAllowed(c)}>{tx(STARTERS[k])}</option>)}</select>
        <span className="status" role="status"><i style={{ background: TONE[st] }} />{t(...STATUS[st])}</span>
        {bad > 0 && <button type="button" className="badge" style={{ border: 0, cursor: "pointer" }} onClick={() => set({ live: true })}>{bad} {bad > 1 ? t("alarms", "Alarme") : t("alarm", "Alarm")}</button>}
        <span style={{ flex: 1 }} />
        <Seg label={t("Learning level", "Lernstufe")} value={level} onChange={(v) => set({ level: v })} options={[["beginner", t("Beginner", "Einsteiger")], ["advanced", t("Advanced", "Fortgeschritten")]]} />
        <Seg label={t("Language", "Sprache")} value={lang} onChange={(v) => set({ lang: v })} options={[["en", "EN"], ["de", "DE"]]} />
      </header>
      <div><div className="navrow on-dark"><nav className="nav on-dark" aria-label={t("Main navigation", "Hauptnavigation")}>{NAV.map((a) => <button key={a.id} type="button" aria-current={a === area ? "page" : undefined} onClick={() => a !== area && go(a.pages[0][0])}>{t(...a.name)}</button>)}</nav>
        <div className="tools"><Search /><button type="button" className="btn" onClick={() => set({ playing: !playing })}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? t("Pause", "Pause") : t("Continue", "Weiter")}</button>
        <button type="button" className="btn icon" title={t("Reset: motor at rest, cold, no faults", "Zurücksetzen: Motor steht, kalt, ohne Fehler")} aria-label={t("Reset simulation", "Simulation zurücksetzen")} onClick={resetAll}><RotateCcw size={16} /></button>
        <label className="row" style={{ gap: 6 }}>{t("Slow motion", "Zeitlupe")}<select value={slow} onChange={(e) => set({ slow: +e.target.value })}>{[20, 60, 150, 400].map((v) => <option key={v} value={v}>1:{v}</option>)}</select></label>
        <button type="button" className="btn icon" aria-pressed={live} title={t("Live graphs", "Live-Grafiken")} aria-label={t("Live graphs", "Live-Grafiken")} onClick={() => set({ live: !live })}><Activity size={16} /></button>
        <button type="button" className="btn icon" title={t("Full screen", "Vollbild")} aria-label={t("Full screen", "Vollbild")} onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.(); }}><Maximize size={16} /></button></div></div>
        {area.pages.length > 1 && <nav className="nav sub on-dark" aria-label={t("Pages", "Seiten")}>{area.pages.map(([k, en, de]) => <button key={k} type="button" aria-current={k === p ? "page" : undefined} onClick={() => go(k)}>{t(en, de)}</button>)}</nav>}</div>
      <main className="main" data-layout={layout}>
        {p === "motor" && <Left />}
        <section className="stage" aria-label={t("3D picture", "3D-Bild")}>
          <Suspense fallback={<p className="hint">{t("Loading the 3D motor", "3D-Motor wird geladen")}</p>}><Viewport active={layout !== "page"} /></Suspense>
          {p !== "field" && layout !== "page" && <ViewBar />}
          <TrueSpeed />
        </section>
        {p === "motor" && <Right />}
        {layout === "split" && <aside key={p} className="side right stack" style={{ padding: "16px 20px 30px" }}><Suspense fallback={wait}>{C && <C />}</Suspense></aside>}
        {layout === "page" && <div key={p} className="page"><Suspense fallback={wait}>{C && <C />}</Suspense></div>}
      </main>
      <div>{live && <Live />}<Chain /></div>
      <footer className="foot"><span>{t("Educational simulator — not for actual motor design, equipment selection, electrical installation, commissioning or safety-system design.", "Lernsimulator – nicht für reale Motorauslegung, Geräteauswahl, Elektroinstallation, Inbetriebnahme oder Sicherheitstechnik.")}</span><span className="credit">{t("Developed by Reza Mardani", "Entwickelt von Reza Mardani")}</span></footer>
    </div>
  );
}
function TrueSpeed() {
  useUI((s) => s.tick); const slow = useUI((s) => s.slow), view = useUI((s) => s.view);
  return <p className="hint"><strong>{t("True speed", "Wahre Drehzahl")}: {num(engine.n)} {rpm()}</strong> · {t("picture slowed", "Bild verlangsamt")} 1:{slow}<br />{tx(VIEWS[view].hint)}</p>;
}
