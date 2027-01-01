import { Check as Tick, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LESSONS, Lesson, P } from "../../data/lessons";
import { num, t, useLang } from "../../i18n";
import { engine, focusPart, run, set, setVariant, setView, ui, useUI } from "../../store";
import { go } from "../nav";
import { Formula } from "../kit";
import { LessonPlot } from "../LessonPlot";

const p = (x: P) => t(...x), KEY = "scm.lessons";
type Progress = Record<string, boolean[]>; // per lesson: which questions were answered correctly
export function readProgress(raw: string | null): Progress {
  try { const v = JSON.parse(raw ?? "{}") as Progress, out: Progress = {}; for (const l of LESSONS) if (Array.isArray(v[l.id])) out[l.id] = l.quiz.map((_, i) => v[l.id][i] === true); return out; } catch { return {}; }
}
const load = () => { try { return readProgress(localStorage.getItem(KEY)); } catch { return {}; } };
const save = (v: Progress) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
export const complete = (v: Progress, l: Lesson) => l.quiz.every((_, i) => v[l.id]?.[i]);
/** Replaces {0}, {1} … by the calculated values of the worked example. */
export const example = (l: Lesson) => l.v().reduce((s, [v, d], i) => s.replaceAll(`{${i}}`, num(v, d)), p(l.ex));
function open(l: Lesson) {
  const s = l.scene; setVariant(s.v ?? "A", { starter: "dol", load: "pump", level: 0.8, ...s.cfg });
  if (s.mount) set({ mount: s.mount }); if (s.option) set((u) => ({ options: { ...u.options, [s.option!]: true } }));
  setView(s.view); if (s.part) focusPart(s.part);
}
/** Order of the answers: fixed per question, so that the right one is not always first. */
export const order = (lesson: number, q: number, n: number) => Array.from({ length: n }, (_, i) => (i + lesson * 2 + q + 1) % n);
function Questions({ l, i, done, onRight }: { l: Lesson; i: number; done: boolean[] | undefined; onRight: (q: number) => void }) {
  const [pick, setPick] = useState<Record<number, number>>({});
  return <section className="stack sec"><h2>{t("Quiz", "Quiz")}</h2>{l.quiz.map((z, q) => {
    const a = pick[q], right = a === 0;
    return <div key={q} className="stack" role="group" aria-label={p(z.q)}><p><strong>{q + 1}. {p(z.q)}</strong> {done?.[q] && a === undefined && <span className="note">{t("already solved", "bereits gelöst")}</span>}</p>
      <div className="answers">{order(i, q, z.o.length).map((k) => <button key={k} type="button" className="btn" aria-pressed={a === k} data-mark={a === undefined ? undefined : k === 0 ? "right" : a === k ? "wrong" : undefined} onClick={() => { setPick((v) => ({ ...v, [q]: k })); if (k === 0) onRight(q); }}>{p(z.o[k])}</button>)}</div>
      {a !== undefined && <p role="alert" className="statusbox" data-tone={right ? "good" : "bad"}><strong>{right ? t("Correct.", "Richtig.") : t("Not quite.", "Nicht ganz.")}</strong> {p(z.why)}</p>}</div>;
  })}</section>;
}
export function Academy() {
  useLang(); useUI((s) => s.revision); const level = useUI((s) => s.level), [prog, setProg] = useState<Progress>(load), want = useUI((s) => s.lesson), [first] = useState(() => LESSONS.find((l) => !complete(load(), l)) ?? LESSONS[0]), i = Math.max(0, LESSONS.findIndex((l) => l.id === (want ?? first.id))), setI = (k: number) => set({ lesson: LESSONS[k].id }), top = useRef<HTMLDivElement>(null);
  const l = LESSONS[i], done = LESSONS.filter((x) => complete(prog, x)).length;
  useEffect(() => { open(LESSONS[i]); top.current?.parentElement?.scrollTo?.(0, 0); }, [i]);
  const nav = <div className="row" style={{ justifyContent: "space-between" }}><button type="button" className="btn" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={16} />{t("Previous", "Zurück")}</button><button type="button" className="btn primary" disabled={i === LESSONS.length - 1} onClick={() => setI(i + 1)}>{t("Next lesson", "Nächste Lektion")}<ChevronRight size={16} /></button></div>;
  const act = l.act && { restart: [t("Restart the motor", "Motor neu starten"), () => run((e) => { const on = e.cfg; e.reset(); e.configure(on); e.start(); })], hold: [engine.held ? t("Release the rotor", "Rotor loslassen") : t("Hold the rotor", "Rotor festhalten"), () => run((e) => e.hold(!e.held))], stop: [engine.on ? t("Stop the motor", "Motor stoppen") : t("Start the motor", "Motor starten"), () => run((e) => (e.on ? e.stop() : e.start()))] }[l.act] as [string, () => void] | undefined;
  return (
    <div className="stack lesson" ref={top}>
      <div className="stack" style={{ gap: 6 }}><label htmlFor="lesson">{t("Lesson", "Lektion")}</label><select id="lesson" value={i} onChange={(e) => setI(+e.target.value)}>{LESSONS.map((x, k) => <option key={x.id} value={k}>{complete(prog, x) ? "✓ " : ""}{k + 1}. {p(x.title)}</option>)}</select>
        <progress max={LESSONS.length} value={done} aria-label={t("Learning progress", "Lernfortschritt")} /><span className="note">{t(`${done} of ${LESSONS.length} lessons completed`, `${done} von ${LESSONS.length} Lektionen abgeschlossen`)}{done > 0 && <> · <button type="button" className="link" onClick={() => { if (confirm(t("Delete your learning progress?", "Lernfortschritt löschen?"))) { setProg({}); save({}); } }}>{t("Reset progress", "Fortschritt löschen")}</button></>}</span></div>
      <h1>{i + 1}. {p(l.title)} {complete(prog, l) && <Tick size={20} aria-label={t("completed", "abgeschlossen")} style={{ color: "var(--net)" }} />}</h1>
      <p style={{ fontSize: 17 }}>{p(l.easy)}</p>
      <section className="stack"><h2>{t("In the 3D motor", "Im 3D-Motor")}</h2><p>{p(l.look)}</p><div className="row">{act && <button type="button" className="btn primary" onClick={act[1]}>{act[0]}</button>}<button type="button" className="btn" onClick={() => open(l)}>{t("Reset the picture", "Bild zurücksetzen")}</button></div></section>
      <section className="stack"><h2>{t("Diagram", "Diagramm")}</h2>{typeof l.dia === "string" ? <LessonPlot id={l.dia} /> : <ol className="steps" data-list={l.list}>{l.dia.map((d) => <li key={d[0]}>{p(d)}</li>)}</ol>}</section>
      <section className="stack"><h2>{t("Worked example", "Rechenbeispiel")}</h2>{l.formula && <Formula>{p(l.formula)}</Formula>}<p>{example(l)}</p></section>
      <details key={l.id + level} open={level === "advanced"}><summary><strong>{t("More detail for advanced learners", "Mehr Tiefe für Fortgeschrittene")}</strong></summary><p style={{ marginTop: 8 }}>{p(l.more)}</p></details>
      {l.page && <p><button type="button" className="link" onClick={() => { const q = l.page!; if (ui().page !== q) go(q); }}>{t("Open the matching tool", "Passendes Werkzeug öffnen")}</button></p>}
      <Questions key={l.id} l={l} i={i} done={prog[l.id]} onRight={(q) => setProg((v) => { const n = { ...v, [l.id]: l.quiz.map((_, k) => k === q || !!v[l.id]?.[k]) }; save(n); return n; })} />
      {nav}
    </div>
  );
}
