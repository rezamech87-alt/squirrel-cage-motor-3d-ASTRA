import { useEffect, useRef, useState } from "react";
import { COMPONENTS } from "../data/components";
import { findAll, type Hit } from "../data/search";
import { t, useLang } from "../i18n";
import { focusPart, parts, set, setView, ui } from "../store";
import { NAV, go } from "./nav";

/** One search for pages, motor parts and lessons. The lesson texts are only loaded when someone searches. */
export function Search() {
  useLang(); const [q, setQ] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(0), [lessons, setLessons] = useState<{ id: string; title: [string, string] }[]>([]), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; addEventListener("pointerdown", off); return () => removeEventListener("pointerdown", off); }, []);
  const load = () => { setOpen(true); if (!lessons.length) void import("../data/lessons").then((m) => setLessons(m.LESSONS)); };
  const hits = open ? findAll(q, [
    ...NAV.flatMap((a) => a.pages.map(([id, en, de]): Hit => ({ kind: "page", id, en, de }))),
    ...parts(ui()).map(([id]): Hit => ({ kind: "part", id, en: COMPONENTS[id].name.en, de: COMPONENTS[id].name.de })),
    ...lessons.map((l): Hit => ({ kind: "lesson", id: l.id, en: l.title[0], de: l.title[1] })),
  ]) : [];
  const pick = (h: Hit) => {
    setOpen(false); setQ("");
    if (h.kind === "page") go(h.id as never); else if (h.kind === "lesson") { set({ lesson: h.id }); go("academy"); } else { go("motor"); setView("exterior"); focusPart(h.id); }
  };
  const KIND = { page: t("Page", "Seite"), part: t("Part", "Teil"), lesson: t("Lesson", "Lektion") };
  return (
    <div className="search" ref={box}>
      <input type="search" role="combobox" aria-expanded={open && q.trim() !== ""} aria-controls="search-hits" aria-activedescendant={hits[at] ? `hit-${at}` : undefined} aria-label={t("Search pages, parts and lessons", "Seiten, Teile und Lektionen suchen")} placeholder={t("Search", "Suchen")} value={q}
        onFocus={load} onChange={(e) => { setQ(e.target.value); setAt(0); load(); }}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); if (e.key === "Enter" && hits[at]) pick(hits[at]); if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(hits.length - 1, at + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(0, at - 1)); } }} />
      {open && q.trim() !== "" && <ul id="search-hits" role="listbox" aria-label={t("Results", "Treffer")}>{hits.map((h, i) => <li key={h.kind + h.id} id={`hit-${i}`} role="option" aria-selected={i === at} onPointerEnter={() => setAt(i)} onClick={() => pick(h)}>{t(h.en, h.de)}<small>{KIND[h.kind]}</small></li>)}{!hits.length && <li className="none">{t("Nothing found. Try a shorter word.", "Nichts gefunden. Versuchen Sie ein kürzeres Wort.")}</li>}</ul>}
    </div>
  );
}
