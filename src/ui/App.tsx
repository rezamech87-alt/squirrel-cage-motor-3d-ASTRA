import { Pause, Play } from "lucide-react";
import { lazy, Suspense, useEffect } from "react";
import { VIEWS } from "../data/views";
import { num, rpm, t, tx, useLang } from "../i18n";
import type { MotorType } from "../sim/machine";
import { Page, configure, engine, frame, set, useUI } from "../store";
import { Chain, STATUS, TONE } from "./Chain";
import { Seg } from "./kit";
import { go } from "./nav";
import { Left, Right, ViewBar } from "./MotorPanels";
import { About } from "./pages/About";
import { Characteristics } from "./pages/Characteristics";
import { Electricity } from "./pages/Electricity";
import { FieldLab } from "./pages/FieldLab";
import { SpeedPage } from "./pages/Speed";
import { TypesPage } from "./pages/Types";
const Viewport = lazy(() => import("../scene/Viewport"));

const PAGES: [Page, string, string][] = [["motor", "3D motor", "3D-Motor"], ["electricity", "Electricity basics", "Grundlagen Elektrizität"], ["field", "Magnetic field", "Magnetfeld"], ["speed", "Speed and poles", "Drehzahl und Pole"], ["characteristics", "Torque and current", "Drehmoment und Strom"], ["types", "Motor types", "Motorarten"], ["about", "About", "Info"]];
const LAYOUT: Record<Page, "scene" | "split" | "page"> = { motor: "scene", field: "split", characteristics: "split", electricity: "page", speed: "page", types: "page", about: "page" };
const PLANNED: [string, string][] = [["C: Permanent magnet synchronous", "C: Permanentmagnet-Synchronmotor"], ["D: Electrically excited synchronous", "D: Elektrisch erregter Synchronmotor"], ["E: Synchronous reluctance", "E: Synchron-Reluktanzmotor"], ["F: Brushed DC", "F: Gleichstrommotor"], ["G: Single-phase capacitor", "G: Einphasen-Kondensatormotor"], ["H: Servo with feedback", "H: Servomotor mit Rückführung"], ["I: Brushless DC", "I: Bürstenloser Gleichstrommotor"], ["J: Stepper", "J: Schrittmotor"]];

export function App() {
  const lang = useLang(), page = useUI((s) => s.page), playing = useUI((s) => s.playing), slow = useUI((s) => s.slow), level = useUI((s) => s.level);
  useUI((s) => s.revision); useUI((s) => s.tick >> 2);
  useEffect(() => {
    let last = performance.now(), acc = 0, id = 0;
    const loop = (now: number) => { const dt = (now - last) / 1000; last = now; frame(dt); acc += dt; if (acc > 0.1) { acc = 0; set((s) => ({ tick: s.tick + 1 })); } id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id);
  }, []);
  const layout = LAYOUT[page], st = engine.status;
  return (
    <div className="app">
      <header className="top on-dark">
        <span className="brand">Electric Motor Engineering Academy</span>
        <select aria-label={t("Motor type", "Motorart")} value={engine.cfg.type} onChange={(e) => configure({ type: e.target.value as MotorType, rExt: e.target.value === "slipring" ? 5 : 0 })}>
          <option value="cage">{t("A: Squirrel-cage induction", "A: Käfigläufer-Asynchronmotor")}</option>
          <option value="slipring">{t("B: Slip-ring induction", "B: Schleifringläufer-Asynchronmotor")}</option>
          {PLANNED.map(([en, de]) => <option key={en} disabled>{t(en, de)} ({t("planned", "geplant")})</option>)}
        </select>
        <span className="status" role="status"><i style={{ background: TONE[st] }} />{t(...STATUS[st])}</span>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn" onClick={() => set({ playing: !playing })}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? t("Pause", "Pause") : t("Continue", "Weiter")}</button>
        <label className="row" style={{ gap: 6 }}>{t("Slow motion", "Zeitlupe")}
          <select value={slow} onChange={(e) => set({ slow: +e.target.value })}>{[20, 60, 150, 400].map((v) => <option key={v} value={v}>1:{v}</option>)}</select></label>
        <Seg label={t("Learning level", "Lernstufe")} value={level} onChange={(v) => set({ level: v })} options={[["beginner", t("Beginner", "Einsteiger")], ["advanced", t("Advanced", "Fortgeschritten")]]} />
        <Seg label={t("Language", "Sprache")} value={lang} onChange={(v) => set({ lang: v })} options={[["en", "EN"], ["de", "DE"]]} />
      </header>
      <nav className="nav on-dark" aria-label={t("Main navigation", "Hauptnavigation")}>{PAGES.map(([p, en, de]) => <button key={p} type="button" aria-current={p === page ? "page" : undefined} onClick={() => go(p)}>{t(en, de)}</button>)}</nav>
      <main className="main" data-layout={layout}>
        {page === "motor" && <Left />}
        <section className="stage" aria-label={t("3D picture", "3D-Bild")}>
          <Suspense fallback={<p className="hint">{t("Loading the 3D motor", "3D-Motor wird geladen")}</p>}><Viewport active={layout !== "page"} /></Suspense>
          {page !== "field" && layout !== "page" && <ViewBar />}
          <TrueSpeed />
        </section>
        {page === "motor" && <Right />}
        {layout === "split" && <aside className="side right stack" style={{ padding: "16px 20px 30px" }}>{page === "field" ? <FieldLab /> : <Characteristics />}</aside>}
        {layout === "page" && <div className="page">{page === "electricity" ? <Electricity /> : page === "speed" ? <SpeedPage /> : page === "types" ? <TypesPage /> : <About />}</div>}
      </main>
      <Chain />
      <footer className="foot"><span>{t("Educational simulator with fictional motors. Not for design, selection, wiring or safety decisions.", "Lernsimulator mit fiktiven Motoren. Nicht für Auslegung, Auswahl, Anschluss oder Sicherheitsentscheidungen.")}</span><span className="credit">{t("Developed by Reza Mardani", "Entwickelt von Reza Mardani")}</span></footer>
    </div>
  );
}
function TrueSpeed() {
  useUI((s) => s.tick); const slow = useUI((s) => s.slow), view = useUI((s) => s.view);
  return <p className="hint"><strong>{t("True speed", "Wahre Drehzahl")}: {num(engine.n)} {rpm()}</strong> · {t("picture slowed", "Bild verlangsamt")} 1:{slow}<br />{tx(VIEWS[view].hint)}</p>;
}
