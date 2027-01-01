/**
 * Published 4-pole, 50 Hz motors that the model is checked against. Values as printed on the data sheets; empty = not printed.
 * They are used for comparison only and do not describe a motor in this simulator. Links: SOURCES.md.
 */
export interface Reference { id: string; source: string; url: string; pn: number; un: number; n: number; i: number; pf: number; ist: number; tst: number; tb: number; eta: number; eta75: number; eta50: number; pf75?: number; pf50?: number; j?: number; mass: number; frame: number }
export const REFERENCES: Reference[] = [
  { id: "15", source: "TECO, 160L, IE3", url: "https://docs.rs-online.com/d86b/A700000013966941.pdf", pn: 15e3, un: 400, n: 1470, i: 27.3, pf: 0.86, ist: 7.8, tst: 2.2, tb: 3.0, eta: 0.921, eta75: 0.923, eta50: 0.903, pf75: 0.83, pf50: 0.74, mass: 145, frame: 160 },
  { id: "90", source: "UM3C, 280M, IE3", url: "https://assets.acdcdrives.co.uk/uploads/datasheets/um/3ph-em-cast/209-UM3C-280M-4-IE3/UM3C-B5.pdf", pn: 90e3, un: 400, n: 1485, i: 155, pf: 0.88, ist: 6.9, tst: 2.0, tb: 2.3, eta: 0.952, eta75: 0.954, eta50: 0.945, mass: 683, frame: 280 },
  { id: "1250", source: "WEG W60, 450C, IC611", url: "https://static.weg.net/medias/downloadcenter/h18/he1/WEG-three-phase-induction-motor-w60-gp-line-50140909-brochure-english.pdf", pn: 1250e3, un: 6000, n: 1490, i: 145.4, pf: 0.85, ist: 5.2, tst: 0.7, tb: 2.2, eta: 0.957, eta75: 0.955, eta50: 0.95, pf75: 0.82, pf50: 0.73, j: 22, mass: 4657, frame: 450 },
  { id: "5000", source: "WEG W60, 560C, IC81W", url: "https://static.weg.net/medias/downloadcenter/h18/he1/WEG-three-phase-induction-motor-w60-gp-line-50140909-brochure-english.pdf", pn: 5e6, un: 6000, n: 1485, i: 558.5, pf: 0.89, ist: 5.0, tst: 0.6, tb: 2.0, eta: 0.967, eta75: 0.965, eta50: 0.967, pf75: 0.88, pf50: 0.84, j: 88, mass: 8357, frame: 560 },
];
