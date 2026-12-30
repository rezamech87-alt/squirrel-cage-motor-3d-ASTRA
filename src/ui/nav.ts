import { Page, engine, set, setView, ui } from "../store";
/** Opens a page. The field page has its own fixed view of the motor. */
export function go(page: Page) {
  const from = ui().page; if (from === page) return;
  set({ page });
  if (page === "field") setView("field"); else if (from === "field") setView("exterior");
  if (page === "field" && !engine.on) { engine.start(); set((s) => ({ revision: s.revision + 1 })); }
}
