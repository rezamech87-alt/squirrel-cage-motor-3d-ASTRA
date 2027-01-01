/** Characteristic frequencies of a rolling bearing with a fixed outer ring, from its geometry. */
export interface BearingGeo { z: number; d: number; D: number; angle: number } // balls, ball diameter, pitch diameter in mm, contact angle in degrees
/** Bearing size 6309, as used in many motors of frame 160. Ball data from a published bearing table. */
export const GEO: BearingGeo = { z: 8, d: 17.462, D: 72.5, angle: 0 };
export function bearingFrequencies(fr: number, g: BearingGeo = GEO) {
  const k = (g.d / g.D) * Math.cos((g.angle * Math.PI) / 180);
  return { bpfo: (g.z / 2) * fr * (1 - k), bpfi: (g.z / 2) * fr * (1 + k), bsf: (g.D / (2 * g.d)) * fr * (1 - k * k), ftf: (fr / 2) * (1 - k) };
}
export const expansion = (length: number, dT: number) => 11.5e-6 * length * dT; // steel, m
