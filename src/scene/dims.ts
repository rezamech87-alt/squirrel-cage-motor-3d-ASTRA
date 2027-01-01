/** Proportions of a fictional 160-size motor. 1 unit = 100 mm, shaft axis = z, drive end = +z. */
export const L = 2.2; // core length
export const CORE_RO = 1.245;
export const GAP = 0.005; // 0.5 mm, drawn in true scale
export const H = 1.6; // shaft height
export const BORE: Record<number, number> = { 2: 0.68, 4: 0.8, 6: 0.88, 8: 0.92, 10: 0.93, 12: 0.93 };
export const SLOT_D: Record<number, number> = { 2: 0.26, 4: 0.25, 6: 0.2, 8: 0.18, 10: 0.17, 12: 0.17 };
export const SHAFT_CORE = 0.3;
/** Mounting dimensions of IEC frame 160L: half the foot hole spacings, and the shaft shoulder from which C = 108 mm is measured. */
export const FOOT = { x: 1.27, front: 0.94, rear: -1.6, shoulder: 2.02 };
/** Bearing of size 6309: 45 x 100 x 25 mm, 8 balls of 17.462 mm. */
export const BRG = { ri: 0.225, ro: 0.5, w: 0.25, z: 8, d: 0.17462, at: 1.77 };
/** Displacement of each group in the exploded view at 100 %. */
export const EXPLODE = { cover: -4.6, fan: -3.7, shieldN: -2.5, bearingN: -1.9, stator: 3.6, rotor: 7.4, bearingD: 9.2, shieldD: 10.3, box: 1.5, encoder: -5.6, cooler: 2.2 };
