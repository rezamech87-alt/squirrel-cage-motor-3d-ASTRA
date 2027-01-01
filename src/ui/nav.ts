import { Page, engine, set, setView, ui } from "../store";
import type { ViewId } from "../data/views";
/** Main areas with their pages. The first page opens when the area is clicked. */
export const NAV: { id: string; name: [string, string]; pages: [Page, string, string][] }[] = [
  { id: "motor", name: ["3D motor", "3D-Motor"], pages: [["motor", "3D motor", "3D-Motor"]] },
  { id: "basics", name: ["How it works", "Funktion"], pages: [["electricity", "Electricity", "Elektrizität"], ["field", "Rotating field", "Drehfeld"], ["speed", "Speed and poles", "Drehzahl und Pole"], ["curve", "Torque and current", "Drehmoment und Strom"], ["circuit", "Equivalent circuit", "Ersatzschaltbild"]] },
  { id: "drives", name: ["Starting and drives", "Start und Antrieb"], pages: [["starting", "Starting methods", "Startverfahren"], ["vfd", "Frequency converter", "Frequenzumrichter"], ["mv", "Low and medium voltage", "Nieder- und Mittelspannung"]] },
  { id: "build", name: ["Construction", "Aufbau"], pages: [["cooling", "Cooling and heat", "Kühlung und Wärme"], ["insulation", "Insulation", "Isolierung"], ["bearings", "Bearings and mounting", "Lager und Bauform"], ["protection", "Protection", "Schutz"], ["design", "Design check", "Auslegung prüfen"]] },
  { id: "use", name: ["Selection", "Auswahl"], pages: [["energy", "Loads and efficiency", "Lasten und Wirkungsgrad"], ["nameplate", "Nameplate", "Typenschild"], ["selection", "Inquiry and offers", "Anfrage und Angebote"], ["retrofit", "Replacement", "Austausch"], ["calculators", "Calculators", "Rechner"]] },
  { id: "state", name: ["Condition", "Zustand"], pages: [["faults", "Faults", "Fehler"], ["monitoring", "Monitoring", "Überwachung"], ["testbench", "Test bench", "Prüfstand"]] },
  { id: "academy", name: ["Lessons", "Lektionen"], pages: [["academy", "Lessons", "Lektionen"]] },
  { id: "about", name: ["About", "Info"], pages: [["about", "About", "Info"]] },
];
const VIEW: Partial<Record<Page, ViewId>> = { field: "field", cooling: "cooling", bearings: "bearing", faults: "transparent", testbench: "bench" };
/** Opens a page and turns the 3D motor to the matching view. */
export function go(page: Page) {
  const from = ui().page; if (from === page) return;
  set({ page }); const v = VIEW[page];
  if (v) setView(v); else if (VIEW[from] || from === "academy") setView("exterior");
  if (page === "field" && !engine.on) { engine.start(); set((s) => ({ revision: s.revision + 1 })); }
}
