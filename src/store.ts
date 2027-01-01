import { create } from "zustand";
import { Config, Engine } from "./sim/engine";
import { TAU, omega, syncSpeed } from "./sim/machine";
import { COMPONENTS } from "./data/components";
import { VIEWS, ViewId } from "./data/views";
import { Mount, VARIANTS, VariantId } from "./data/variants";

export type Lang = "en" | "de";
export type Page = "motor" | "electricity" | "field" | "speed" | "curve" | "circuit" | "starting" | "vfd" | "mv" | "cooling" | "insulation" | "bearings" | "protection" | "design" | "energy" | "nameplate" | "selection" | "retrofit" | "calculators" | "faults" | "monitoring" | "testbench" | "academy" | "about";
export type Axis = "x" | "z";
export interface Options { encoder: boolean; heater: boolean; insulated: boolean; grease: boolean; groundBrush: boolean; skew: boolean }
export interface UI {
  lang: Lang; page: Page; level: "beginner" | "advanced"; playing: boolean; slow: number; tick: number; revision: number;
  view: ViewId; nonce: number; focus: string | null;
  frame: number; explode: number; section: { on: boolean; axis: Axis; pos: number; rotor: boolean };
  hidden: string[]; only: string[] | null; selected: string | null; hovered: string | null;
  phases: boolean; parts: number; live: boolean; // phase colours, separation of rotor parts, graph strip
  air: boolean; field: boolean; labels: boolean; options: Options;
  fieldLines: boolean; fieldVectors: boolean; slotCurrents: boolean; rotorCurrents: boolean; forces: boolean;
  quality: "auto" | "high" | "low"; slowPc: boolean; lesson: string | null; variant: VariantId; mount: Mount; heat: number; // heating runs `heat` times faster than time
}
const saved = (k: string) => { try { return localStorage.getItem("scm." + k); } catch { return null; } };
export const useUI = create<UI>(() => ({
  lang: saved("lang") === "de" ? "de" : "en", page: "motor", level: saved("level") === "advanced" ? "advanced" : "beginner",
  playing: true, slow: 60, tick: 0, revision: 0,
  view: "exterior", nonce: 0, focus: null, frame: 1, explode: 0, section: { on: false, axis: "x", pos: 0, rotor: false },
  hidden: [], only: null, selected: null, hovered: null, air: false, field: false, labels: false,
  phases: false, parts: 0, live: typeof innerHeight === "number" && innerHeight >= 1000, variant: "A", mount: "B3", heat: 60,
  options: { encoder: false, heater: true, insulated: false, grease: true, groundBrush: false, skew: true },
  fieldLines: true, fieldVectors: true, slotCurrents: true, rotorCurrents: true, forces: false, quality: "auto", slowPc: false, lesson: null,
}));
export const ui = useUI.getState;
export const set = useUI.setState;
useUI.subscribe((s, p) => {
  if (s.lang !== p.lang) document.documentElement.lang = s.lang;
  if (s.lang !== p.lang || s.level !== p.level) try { localStorage.setItem("scm.lang", s.lang); localStorage.setItem("scm.level", s.level); } catch { /* private mode */ }
});
if (typeof document !== "undefined") document.documentElement.lang = ui().lang;

export const engine = new Engine();
engine.start(); engine.settle();
/** Slowed-down angles for the picture only. The true speed always comes from `engine`. */
export const shown = { rotor: 0, field: 0, dt: 0, own: 0 };

export interface Sample { t: number; I: number; U: number; n: number; T: number; P: number; s: number; W: number }
/** Last seconds of operation for the graph strip, sampled with the screen refresh of the numbers. */
export const trend: Sample[] = [];
export function sample() {
  const e = engine, m = e.machine, last = trend.at(-1); if (last && e.time < last.t) trend.length = 0; if (last && e.time === last.t) return;
  trend.push({ t: e.time, I: e.iLine / m.rated.i1, U: e.supply.u / m.un, n: e.n / syncSpeed(e.cfg.mains, m.poles), T: e.op.t / m.tn, P: e.op.pin / m.rated.pin, s: e.on ? e.op.s * 100 : 0, W: e.thermal.wind }); if (trend.length > 240) trend.shift();
}
export function frame(dtReal: number) {
  const u = ui(), dt = Math.min(0.05, dtReal);
  shown.dt = u.playing ? dt : 0;
  if (!u.playing) return;
  engine.step(dt, u.heat);
  shown.rotor = (shown.rotor + (omega(engine.n) * dt) / u.slow) % (TAU * 1000);
  if (engine.on) shown.field = (shown.field + (omega(engine.ns) * dt) / u.slow) % (TAU * 1000);
}
export const configure = (p: Partial<Config>) => { engine.configure(p); set((s) => ({ revision: s.revision + 1 })); };
/** Changes the motor construction and loads its preset. The new motor starts at its steady operating point. */
export function setVariant(v: VariantId, keep: Partial<Config> = {}) {
  const V = VARIANTS[v], mount = V.mounts.includes(ui().mount) ? ui().mount : V.mounts[0];
  engine.reset(); engine.configure({ ...V.preset, cooling: V.cooling, fault: null, f: 50, ...keep }); engine.start(); engine.settle();
  set((s) => ({ variant: v, mount, revision: s.revision + 1, hidden: [], selected: null, options: { ...s.options, insulated: v !== "A" && v !== "G", groundBrush: v === "B" } })); setView("exterior");
}
/** Back to the healthy motor at rest with its current settings; clears faults, alarms, temperatures and the graphs. */
export function resetAll() { engine.configure({ fault: null }); engine.reset(); trend.length = 0; shown.rotor = shown.field = 0; set((s) => ({ playing: true, revision: s.revision + 1 })); }
export const run = (f: (e: Engine) => void) => { f(engine); set((s) => ({ revision: s.revision + 1 })); };
export function setView(id: ViewId) {
  const v = VIEWS[id];
  set((s) => ({
    view: id, nonce: s.nonce + 1, focus: null, hidden: [], only: v.only ?? null, frame: v.frame ?? (id === "cooling" && VARIANTS[s.variant].body !== "ribbed" ? 0.15 : 1), explode: v.explode ?? 0,
    section: { on: !!v.section, axis: v.section ?? "x", pos: v.at ?? 0, rotor: v.section === "z" }, air: !!v.air, field: !!v.field, phases: !!v.phases, parts: v.parts ?? 0,
  }));
}
/** Shows a part and moves the camera to it. Parts that this motor does not have are only explained. */
export const focusPart = (id: string) => set((s) => ({ selected: id, focus: id, nonce: s.nonce + 1, hidden: s.hidden.filter((x) => x !== id), only: s.only && !s.only.includes(id) ? null : s.only }));
/** Parts that exist in the motor as it is configured now. */
export function parts(s: UI) {
  const V = VARIANTS[s.variant], o = s.options as unknown as Record<string, boolean>, cool = engine.cfg.cooling, foot = s.mount === "B3" || s.mount === "B35";
  return Object.entries(COMPONENTS).filter(([id, c]) => (!c.body || c.body.includes(V.body)) && (!c.option || o[c.option]) && (!c.cooling || c.cooling.includes(cool)) && (id !== "flange" || s.mount !== "B3") && (id !== "feet" || foot) && (id !== "flamepath" || V.ex) && (id !== "oil" || V.sleeve) && (id !== "insulatedBearing" || !V.sleeve) && (id !== "encoder" || (cool !== "IC416" && V.body !== "open" && cool !== "IC81W")));
}
export const visible = (s: UI, id: string) => !s.hidden.includes(id) && (!s.only || s.only.includes(id));
