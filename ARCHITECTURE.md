# Architecture

React, Three.js (React Three Fiber), Zustand, Recharts, Vite, TypeScript.

| Topic | Files |
| --- | --- |
| Circuit and torque-speed | `src/sim/machine.ts` |
| Motion, supply, starting, drive | `src/sim/engine.ts`, `drive.ts` |
| Loads, heat, bearings, duty | `loads.ts`, `thermal.ts`, `bearing.ts`, `duty.ts` |
| Faults, signals, alarms | `faults.ts`, `signals.ts`, `alarms.ts` |
| Design check | `design.ts` |
| Data exchange | `interface.ts`, `src/data/inquiry.ts` |
| Geometry | `src/scene/` with dimensions in `dims.ts` |
| Texts, parts, lessons | `src/data/` |
| Languages | `src/i18n.ts`, every text as an English and German pair |
| Pages and controls | `src/ui/` |

`src/sim` contains no display code and runs without a browser.

**One state.** `src/store.ts` holds one `engine`. Every graph, number and animation reads it. Display settings are kept separately.

**Time.** The screen loop hands the elapsed time to the engine, which works in fixed steps of 0.5 ms. Pauses stop the engine. Slow motion only changes the angles in the picture.

**Speed.** Repeated parts are instanced. Pages, lessons and the 3D view load when needed. The view stops drawing on pages without a picture. Automatic quality switches shadows and high resolution off after two measurements below 30 pictures per second. React Three Fiber frees geometry and materials when parts disappear.

**Not built:** separate detail levels by distance. The whole motor has about 230,000 triangles, and the measurement showed no need.

**Tools.** `npx vite-node tools/fit.ts` repeats the fit to the data sheets. `npx vite-node tools/tables.ts` prints the tables in these documents. Opening the app with `?debug` gives browser tests access to the state.
