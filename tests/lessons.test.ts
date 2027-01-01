import { describe, expect, it } from "vitest";
import { LESSONS } from "../src/data/lessons";
import { PLOTS } from "../src/ui/LessonPlot";
import { order, readProgress, complete } from "../src/ui/pages/Academy";

const pairs = LESSONS.flatMap((l) => [l.title, l.easy, l.more, l.look, l.ex, ...(l.formula ? [l.formula] : []), ...(Array.isArray(l.dia) ? l.dia : []), ...l.quiz.flatMap((q) => [q.q, q.why, ...q.o])]);
describe("31 lessons", () => {
  it("has 31 lessons with different ids", () => { expect(LESSONS).toHaveLength(31); expect(new Set(LESSONS.map((l) => l.id)).size).toBe(31); });
  it("has both languages everywhere", () => { for (const [en, de] of pairs) { expect(en.trim()).not.toBe(""); expect(de.trim()).not.toBe(""); } });
  it("long texts are really translated", () => { for (const [en, de] of pairs) if (en.length > 40) expect(de).not.toBe(en); });
  it.each(LESSONS.map((l) => [l.id, l] as const))("%s: example values are finite and all used in both languages", (_, l) => {
    const v = l.v(); expect(v.length).toBeGreaterThan(0); for (const [x] of v) expect(Number.isFinite(x)).toBe(true);
    for (const s of l.ex) { v.forEach((_, i) => expect(s).toContain(`{${i}}`)); expect(new Set(s.match(/\{\d\}/g)).size).toBe(v.length); }
  });
  it.each(LESSONS.map((l) => [l.id, l] as const))("%s: two questions with three different answers and an explanation", (_, l) => {
    expect(l.quiz.length).toBeGreaterThanOrEqual(2);
    for (const q of l.quiz) for (const k of [0, 1]) expect(new Set(q.o.map((o) => o[k])).size).toBe(q.o.length);
  });
  it("the right answer is not always at the same place", () => { const at = LESSONS.flatMap((l, i) => l.quiz.map((q, k) => order(i, k, q.o.length).indexOf(0))); for (const p of [0, 1, 2]) expect(at.filter((x) => x === p).length).toBeGreaterThan(10); });
});
describe("lesson diagrams", () => {
  it.each(Object.entries(PLOTS))("%s contains only finite values", (_, f) => {
    const p = f(); if ("bars" in p) { for (const b of p.bars) expect(b[1]).toBeGreaterThan(0); return; }
    expect(p.data.length).toBeGreaterThan(20); for (const c of p.curves) { const v = (p.data as Record<string, number | undefined>[]).map((r) => r[c.key]).filter((x) => x !== undefined); expect(v.length).toBeGreaterThan(20); expect(v.every(Number.isFinite)).toBe(true); }
  });
});
describe("learning progress", () => {
  it("survives damaged storage", () => { expect(readProgress("nonsense")).toEqual({}); expect(readProgress(null)).toEqual({}); expect(readProgress("null")).toEqual({}); expect(readProgress('{"foo":[true]}')).toEqual({}); });
  it("counts a lesson only when every question is right", () => { const l = LESSONS[0]; expect(complete(readProgress(`{"${l.id}":[true,false]}`), l)).toBe(false); expect(complete(readProgress(`{"${l.id}":[true,true]}`), l)).toBe(true); });
});
