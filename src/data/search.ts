export interface Hit { kind: "page" | "part" | "lesson"; id: string; en: string; de: string }
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
/** Finds every word of the query in the English or German name. Names that start with the query come first. */
export function findAll(query: string, all: Hit[], max = 8): Hit[] {
  const q = norm(query).trim(); if (!q) return [];
  const words = q.split(/\s+/), score = (h: Hit) => [h.en, h.de].reduce((s, n) => { const x = norm(n); return words.every((w) => x.includes(w)) ? Math.max(s, x.startsWith(q) ? 3 : x.split(/[\s,-]+/).some((w) => w.startsWith(words[0])) ? 2 : 1) : s; }, 0);
  return all.map((h) => [score(h), h] as const).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, max).map(([, h]) => h);
}
