import { create } from "zustand";
import { Config, Engine } from "./sim/engine";
import { TAU, omega } from "./sim/machine";
import { VIEWS, ViewId } from "./data/views";

export type Lang = "en" | "de";
export type Page = "motor" | "electricity" | "field" | "speed" | "characteristics" | "types" | "about";
export type Axis = "x" | "z";
export interface Options { flange: boolean; encoder: boolean; heater: boolean; insulated: boolean; grease: boolean }
export interface UI {
  lang: Lang; page: Page; level: "beginner" | "advanced"; playing: boolean; slow: number; tick: number; revision: number;
  view: ViewId; nonce: number; focus: string | null;
  frame: number; explode: number; section: { on: boolean; axis: Axis; pos: number; rotor: boolean };
  hidden: string[]; only: string[] | null; selected: string | null; hovered: string | null;
  air: boolean; field: boolean; labels: boolean; options: Options;
  fieldLines: boolean; fieldVectors: boolean; slotCurrents: boolean; rotorCurrents: boolean; forces: boolean;
  quality: "high" | "low";
}
const saved = (k: string) => { try { return localStorage.getItem("ema." + k); } catch { return null; } };
export const useUI = create<UI>(() => ({
  lang: saved("lang") === "de" ? "de" : "en", page: "motor", level: saved("level") === "advanced" ? "advanced" : "beginner",
  playing: true, slow: 60, tick: 0, revision: 0,
  view: "exterior", nonce: 0, focus: null, frame: 1, explode: 0, section: { on: false, axis: "x", pos: 0, rotor: false },
  hidden: [], only: null, selected: null, hovered: null, air: false, field: false, labels: false,
  options: { flange: false, encoder: false, heater: true, insulated: false, grease: true },
  fieldLines: true, fieldVectors: true, slotCurrents: true, rotorCurrents: true, forces: false, quality: "high",
}));
export const ui = useUI.getState;
export const set = useUI.setState;
useUI.subscribe((s, p) => {
  if (s.lang !== p.lang) document.documentElement.lang = s.lang;
  if (s.lang !== p.lang || s.level !== p.level) try { localStorage.setItem("ema.lang", s.lang); localStorage.setItem("ema.level", s.level); } catch { /* private mode */ }
});
document.documentElement.lang = ui().lang;

export const engine = new Engine();
engine.start(); engine.settle();
/** Slowed-down angles for the picture only. The true speed always comes from `engine`. */
export const shown = { rotor: 0, field: 0, dt: 0 };

export function frame(dtReal: number) {
  const u = ui(), dt = Math.min(0.05, dtReal);
  shown.dt = u.playing ? dt : 0;
  if (!u.playing) return;
  engine.step(dt);
  shown.rotor = (shown.rotor + (omega(engine.n) * dt) / u.slow) % (TAU * 1000);
  if (engine.on) shown.field = (shown.field + (omega(engine.ns) * dt) / u.slow) % (TAU * 1000);
}
export const configure = (p: Partial<Config>) => {
  const type = p.type !== undefined && p.type !== engine.cfg.type;
  engine.configure(p);
  set((s) => ({ revision: s.revision + 1, ...(type ? { hidden: [], selected: null, ...(s.only ? { only: VIEWS[s.view].only ?? null } : {}) } : {}) }));
  if (type && engine.cfg.type === "cage" && ui().view === "sliprings") setView("exterior");
};
export const run = (f: (e: Engine) => void) => { f(engine); set((s) => ({ revision: s.revision + 1 })); };
export function setView(id: ViewId) {
  const v = VIEWS[id];
  set((s) => ({
    view: id, nonce: s.nonce + 1, focus: null, hidden: [], only: v.only ?? null, frame: v.frame ?? 1, explode: v.explode ?? 0,
    section: { on: !!v.section, axis: v.section ?? "x", pos: v.at ?? 0, rotor: v.section === "z" }, air: !!v.air, field: !!v.field,
  }));
}
export const focusPart = (id: string) => set((s) => ({ selected: id, focus: id, nonce: s.nonce + 1 }));
export const visible = (s: UI, id: string) => !s.hidden.includes(id) && (!s.only || s.only.includes(id));
