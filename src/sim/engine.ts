import { DEFAULT_SPEC, FN, KeyPoints, Machine, Op, RT3, Spec, Supply, TAU, keyPoints, makeMachine, omega, solve, syncSpeed } from "./machine";
import { LOADS, LoadKind, loadShape } from "./loads";
import { CoolState, Cooling, Thermal } from "./thermal";
import type { FaultId } from "./faults";

export type Starter = "dol" | "yd" | "soft" | "vfd";
export type Control = "vf" | "sensorless" | "closed";
export interface Config extends Spec {
  starter: Starter; f: number; load: LoadKind; level: number; inertia: number; // extra inertia factor on top of the load preset
  mains: number; // grid frequency 50 or 60 Hz
  ydSwitch: number; softU0: number; softRamp: number; // speed share, voltage share, seconds
  vfdRamp: number; vfdLimit: number; control: Control;
  cooling: Cooling; ambient: number; water: number; fault: FaultId | null;
}
export const DEFAULTS: Config = { ...DEFAULT_SPEC, starter: "dol", f: 50, load: "pump", level: 0.8, inertia: 1, mains: 50, ydSwitch: 0.85, softU0: 0.4, softRamp: 6, vfdRamp: 5, vfdLimit: 1.5, control: "vf", cooling: "IC411", ambient: 25, water: 25, fault: null };
export type Status = "off" | "coasting" | "starting" | "running" | "overload" | "stalled" | "held" | "generating" | "tripped";
export type Trip = "speed" | "heat" | "current" | "encoder" | null;
export const DRIVE_EFF = 0.97;
/** Star-delta needs a winding made for delta at the line voltage; here that means low voltage at 400 or 690 V. */
export const ydAllowed = (c: Pick<Config, "un">) => c.un <= 690;
export const maxFrequency = (m: Machine) => Math.min(87, Math.floor((m.nMax * m.poles) / 120));

const DT = 0.0005;
/** The one authoritative simulation state. Everything on screen reads from here. */
export class Engine {
  cfg: Config = { ...DEFAULTS }; machine!: Machine; op!: Op; thermal = new Thermal();
  on = false; held = false; trip: Trip = null;
  n = 0; time = 0; since = 0; fOut = 0; uOut = 0; stage: "star" | "delta" | "ramp" | "bypass" | "direct" | "drive" = "direct";
  tLoad = 0; accel = 0; limited = false; energy = 0; startHeat = 0; starts = 0;
  private stallTime = 0;
  constructor(p: Partial<Config> = {}) { this.configure({ ...DEFAULTS, ...p }); this.thermal.reset(this.cfg.ambient); }

  configure(p: Partial<Config>) {
    this.cfg = { ...this.cfg, ...p }; const c = this.cfg, s = this.machine?.spec;
    if (!s || s.pn !== c.pn || s.un !== c.un || s.poles !== c.poles || s.cage !== c.cage) { this.machine = makeMachine({ pn: c.pn, un: c.un, poles: c.poles, cage: c.cage }); this.kp = null; this.n = Math.min(this.n, this.machine.nMax * 0.95); }
    if (c.starter === "yd" && !ydAllowed(c)) c.starter = "dol";
    c.f = Math.min(maxFrequency(this.machine), Math.max(5, c.f));
    if (p.starter && this.on) this.start();
    this.refresh();
  }
  get faultLevel() { return this.cfg.fault; }
  /** Fundamental frequency at the motor terminals. */
  get f() { return this.cfg.starter === "vfd" ? (this.on ? this.fOut : this.cfg.f) : this.cfg.mains; }
  get ns() { return syncSpeed(Math.max(this.f, 0.001), this.cfg.poles); }
  get j() { return this.machine.j * (1 + LOADS[this.cfg.load].inertia * this.cfg.inertia) ; }
  get supply(): Supply {
    if (!this.on) return { u: 0, f: 0 };
    const F = this.cfg.fault, k = F === "undervoltage" ? 0.75 : 1;
    return { u: this.uOut * k, f: this.f, neg: F === "imbalance" ? 0.05 : F === "turnFault" ? 0.03 : 0, open: F === "phaseLoss" && this.cfg.starter !== "vfd" };
  }
  /** Supply that the torque-speed curve on screen belongs to: the voltage and frequency present right now, or the full values when off. */
  get curveSupply(): Supply {
    const c = this.cfg, un = this.machine.un;
    if (c.starter === "vfd") { const f = this.on ? Math.max(3, this.fOut) : c.f; return { u: this.on ? this.uOut : un * Math.min(1, f / FN), f }; }
    return { u: this.on ? this.uOut : un, f: c.mains };
  }
  /** Highest voltage-frequency characteristic: proportional up to the base frequency, then constant (field weakening). */
  vf(f: number) {
    const { un } = this.machine, base = un * Math.min(1, f / FN), i = this.op ? Math.min(this.op.i1, 1.6 * this.machine.rated.i1) : 0;
    // Resistive voltage drop is compensated, otherwise the flux would collapse at low frequency.
    return Math.min(un, base + RT3 * i * this.machine.r1 * (this.cfg.control === "vf" ? 0.9 : 1) * Math.max(0, 1 - f / FN));
  }
  private control(h: number) {
    const c = this.cfg, m = this.machine, un = m.un; this.since += h; this.limited = false;
    if (c.starter === "dol") { this.stage = "direct"; this.uOut = un; }
    else if (c.starter === "yd") {
      if (this.stage === "star" && this.since > 0.3 && (this.n > c.ydSwitch * this.ns || this.since > 12)) this.stage = "delta";
      this.uOut = this.stage === "star" ? un / RT3 : un;
    } else if (c.starter === "soft") {
      const x = Math.min(1, this.since / Math.max(0.1, c.softRamp)); this.uOut = un * (c.softU0 + (1 - c.softU0) * x); this.stage = x >= 1 && this.n > 0.9 * this.ns ? "bypass" : "ramp";
    } else {
      this.stage = "drive"; const lim = (c.fault === "driveLimit" ? 0.75 : c.vfdLimit) * m.rated.i1, rate = FN / Math.max(0.5, c.vfdRamp), i = this.op.i1;
      const fr = (this.n * m.poles) / 120, slipMax = Math.min(FN, 2.4 * m.rated.f2);
      // Vector control adds the slip frequency, so the shaft and not the field reaches the set speed.
      const comp = c.control === "vf" || this.op.s <= 0 ? 0 : Math.min(this.op.f2, 2 * m.rated.f2) * (c.control === "closed" ? 1 : 0.9), target = c.f + comp, up = target > this.fOut;
      if (i > lim) { this.limited = true; this.fOut += Math.sign(fr - this.fOut) * rate * 4 * h; }
      else if (up && this.fOut - fr < slipMax + 1.5) this.fOut = Math.min(target, this.fOut + rate * h);
      else if (!up) this.fOut = Math.max(target, this.fOut - rate * h);
      this.fOut = Math.max(0.5, this.fOut); this.uOut = this.vf(this.fOut);
    }
  }
  loadTorque(n: number) {
    const c = this.cfg, tn = this.machine.tn, r = n / this.machine.rated.n, base = c.level * tn * loadShape(c.load, r);
    if (c.load === "overhauling") return this.on ? base : 1.5 * tn;
    return c.fault === "overload" || c.fault === "overcurrent" ? base * 1.45 : c.fault === "jam" ? base + 3.4 * tn : c.fault === "misalign" ? base * 1.04 : base;
  }
  get blocked() { return this.held || this.cfg.fault === "locked"; }
  start() { this.on = true; this.trip = null; this.since = 0; this.startHeat = 0; this.starts++; this.stallTime = 0; this.stage = this.cfg.starter === "yd" ? "star" : "direct"; this.fOut = this.cfg.starter === "vfd" ? Math.max(0.5, (this.n * this.cfg.poles) / 120) : this.cfg.mains; this.uOut = this.cfg.starter === "vfd" ? this.vf(this.fOut) : this.machine.un; this.control(0); this.refresh(); }
  stop() { this.on = false; this.refresh(); }
  hold(v: boolean) { this.held = v; if (v) this.n = 0; this.refresh(); }
  reset() { this.on = this.held = false; this.trip = null; this.n = this.time = this.energy = this.startHeat = this.starts = 0; this.thermal.reset(this.cfg.ambient); this.refresh(); }
  private kill(t: Trip) { this.on = false; this.trip = t; }

  private refresh() { this.op = solve(this.machine, this.supply, this.n); this.tLoad = this.n === 0 ? Math.min(Math.max(this.op.t, 0), Math.max(0, this.loadTorque(0))) : this.loadTorque(this.n); }
  get cool(): CoolState { const c = this.cfg, F = c.fault; return { cooling: c.cooling, ambient: c.ambient, water: c.water, blocked: F === "blockedFan" ? 0.8 : 0, fanOff: F === "fanLoss", waterOff: F === "water" }; }
  /** `heatScale` speeds up heating only, because it takes hours in reality. A start keeps its true duration, so its heat is not multiplied. */
  step(dt: number, heatScale = 1) {
    if (!(dt > 0)) return;
    const steps = Math.max(1, Math.round(dt / DT)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      if (this.on) this.control(h);
      const o = (this.op = solve(this.machine, this.supply, this.n)); let net = o.tShaft - this.loadTorque(this.n);
      if (this.blocked || (this.n <= 0 && net <= 0)) { this.n = 0; net = 0; } 
      this.accel = net / this.j; this.n = Math.max(0, this.n + (this.accel * h * 60) / TAU);
      this.startHeat += o.pcu2 * h; this.energy += o.pin * h;
      if (this.n > this.machine.nMax * 1.02) this.kill("speed");
    }
    this.time += dt; const m = this.machine, F = this.cfg.fault;
    const extra = F === "turnFault" && this.on ? 0.5 * Thermal.heat(m.rated) : F === "hot" && this.on ? 0.9 * Thermal.heat(m.rated) : F === "restarts" && this.on ? 0.8 * Thermal.heat(m.rated) : 0;
    this.thermal.step(m, this.op, this.cool, this.n / m.rated.n, dt * (this.on && this.blocked ? Math.min(heatScale, 10) : this.on && this.n < 0.9 * this.ns ? 1 : heatScale), extra, F === "bearing" ? 45 : F === "lube" ? 60 : F === "bearingCurrent" ? 25 : F === "misalign" ? 15 : 0);
    this.stallTime = this.on && this.n < 0.6 * this.ns && this.op.i1 > 1.6 * m.rated.i1 && this.accel < 0.02 * (m.tn / this.j) ? this.stallTime + dt : 0;
    if (this.on && this.thermal.wind > 165) this.kill("heat");
    if (this.on && F === "encoder" && this.cfg.starter === "vfd" && this.cfg.control === "closed" && this.since > 1) this.kill("encoder");
    this.refresh();
  }
  /** Jumps to the steady operating point and temperature. */
  settle() {
    if (!this.on) this.start();
    this.since = 1e3; if (this.cfg.starter === "yd") this.stage = "delta"; if (this.cfg.starter === "vfd") { this.fOut = this.cfg.f; this.uOut = this.vf(this.fOut); }
    this.n = this.blocked ? 0 : this.ns * 0.985; for (let i = 0; i < 150; i++) this.step(0.02);
    const t = this.thermal.steady(this.machine, this.op, this.cool, this.n / this.machine.rated.n); this.thermal.wind = Math.min(t.wind, 164); this.thermal.frame = t.frame; this.thermal.bearing = this.cfg.ambient + 0.55 * (t.frame - this.cfg.ambient) + 22; this.time = this.startHeat = this.energy = 0;
  }
  /** Current in the supply cable. In star the line carries 1/√3 of the star-equivalent value; a drive draws only what its power needs. */
  get iLine() {
    const { starter } = this.cfg, i = this.op.i1; if (!this.on) return 0;
    return starter === "yd" && this.stage === "star" ? i / RT3 : starter === "vfd" ? Math.abs(this.op.pin) / (DRIVE_EFF * RT3 * this.machine.un * 0.95) : i;
  }
  get efficiency() { return this.op.pin > 0 && this.op.pshaft > 0 ? this.op.pshaft / this.op.pin : 0; }
  get status(): Status {
    if (!this.on) return this.trip ? "tripped" : this.n > 1 ? "coasting" : "off";
    if (this.blocked) return "held"; if (this.stallTime > 0.4) return "stalled"; if (this.op.pin < 0) return "generating";
    if (this.accel > 0.02 * (this.machine.tn / this.j) && (this.cfg.starter === "vfd" ? this.fOut < this.cfg.f - 0.2 : this.n < 0.97 * this.ns)) return "starting";
    return this.op.i1 > 1.08 * this.machine.rated.i1 ? "overload" : "running";
  }
  /** Power flow in W. Input equals the sum of all losses, the load and the acceleration. */
  get power() { const o = this.op, load = this.tLoad * omega(this.n); return { in: o.pin, cu1: o.pcu1, fe: o.pfe, gap: o.pag, cu2: o.pcu2, mech: o.pconv, fw: o.pfw, add: o.padd, load, accel: o.pshaft - load }; }
  private kp: { key: string; v: KeyPoints } | null = null;
  points(): KeyPoints { const f = this.cfg.starter === "vfd" ? this.cfg.f : this.cfg.mains, key = "" + f; if (this.kp?.key !== key) this.kp = { key, v: keyPoints(this.machine, { u: Math.min(1, f / FN) * this.machine.un, f }) }; return this.kp.v; }
}
/** Runs one start from standstill without touching the engine on screen; used for comparing starting methods. */
export function simulateStart(cfg: Partial<Config>, tMax = 40, dt = 0.02) {
  const e = new Engine({ ...cfg, fault: null }); e.start(); const target = () => (e.cfg.starter === "vfd" ? syncSpeed(e.cfg.f, e.cfg.poles) : e.ns);
  const rows: { t: number; n: number; i: number; T: number; L: number }[] = []; let iMax = 0, tDone = NaN;
  for (let t = 0; t < tMax; t += dt) {
    rows.push({ t, n: e.n, i: e.iLine / e.machine.rated.i1, T: e.op.t / e.machine.tn, L: e.tLoad / e.machine.tn }); iMax = Math.max(iMax, e.iLine); e.step(dt);
    if (Number.isNaN(tDone) && e.n > 0.94 * target() && (e.cfg.starter !== "vfd" || e.fOut >= e.cfg.f - 0.01)) tDone = t; if (t > tDone + 0.12 * tDone + 0.3) break;
  }
  return { rows, iMax: iMax / e.machine.rated.i1, tDone, started: !Number.isNaN(tDone), rotorHeat: e.startHeat, energy: e.energy, tStart: rows[1]?.T ?? 0 };
}
export { FN };
