import { RT3, omega } from "./machine";
/** Nameplate arithmetic for balanced sinusoidal three-phase supply. SI units. */
export const ratedCurrent = (pOut: number, u: number, eta: number, pf: number) => pOut / (RT3 * u * eta * pf);
export const torqueOf = (p: number, n: number) => (n === 0 ? 0 : p / omega(n));
export const powerOf = (t: number, n: number) => t * omega(n);
export const inputPower = (pOut: number, eta: number) => pOut / eta;
export const lossesOf = (pOut: number, eta: number) => pOut / eta - pOut;
export const annualEnergy = (pOut: number, eta: number, hours: number, load = 1) => ((pOut * load) / eta / 1000) * hours; // kWh
/** Mean accelerating torque gives the run-up time: t = J ω / T. */
export const runUpTime = (j: number, n: number, tAcc: number) => (tAcc > 0 ? (j * omega(n)) / tAcc : Infinity);
