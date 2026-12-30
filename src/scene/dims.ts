/** Proportions of a fictional 160-size motor. 1 unit = 100 mm, shaft axis = z, drive end = +z. */
export const L = 2.0; // core length
export const CORE_RO = 1.245;
export const GAP = 0.012; // about twice the real gap, so that it can be seen
export const H = 1.6; // shaft height
export const BORE: Record<number, number> = { 2: 0.68, 4: 0.8, 6: 0.88, 8: 0.92, 10: 0.93, 12: 0.93 };
export const SLOT_D: Record<number, number> = { 2: 0.26, 4: 0.23, 6: 0.2, 8: 0.18, 10: 0.17, 12: 0.17 };
export const SHAFT_CORE = 0.3;
export const ROTOR_SLOTS_WOUND: Record<number, number> = { 2: 24, 4: 48, 6: 54, 8: 72, 10: 90, 12: 108 };
/** Displacement of each group in the exploded view at 100 %. */
export const EXPLODE = { cover: -4.6, fan: -3.7, shieldN: -2.5, bearingN: -1.9, stator: 3.6, rotor: 7.4, bearingD: 9.2, shieldD: 10.3, box: 1.5, encoder: -5.6, slip: -5.4 };
