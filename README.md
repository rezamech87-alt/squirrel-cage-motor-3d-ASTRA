# Electric Motor Engineering Academy

An interactive 3D simulator that explains how electric motors work, in English and German, for beginners and for advanced learners. Developed by Reza Mardani.

**Stage one** contains two complete induction motors: squirrel-cage and slip-ring.

| Page | What you can do |
| --- | --- |
| 3D motor | Start, load, stall and coast the motor. 14 views: complete, transparent, two sections, stator, rotor, air gap, winding, bearing, terminal box, slip rings, cooling air, field, exploded. Click any part for an explanation, isolate it or hide it. |
| Electricity basics | Seven lessons: Ohm's law and energy, direct and alternating current, three phases, line and phase values, power factor, sine and pulses, voltage levels |
| Magnetic field | See the field rotate while the stator stands still, for 2 to 12 poles |
| Speed and poles | Calculator for synchronous speed, and the four speeds that are often mixed up |
| Torque and current | Live curves, key points, experiments, external rotor resistance, comparison of cage, slip-ring and converter |
| Motor types | Ten types and seven families. Types without their own model are marked "planned". |

The picture runs in slow motion. The true speed is always shown next to it.

## Run it

Node 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Checks: `npm test` (physics, geometry, content), `npm run build`, `npm run e2e` (browser; run the build first, and `npx playwright install chromium` once).

## Publish

`.github/workflows/pages.yml` publishes to GitHub Pages. It only runs when started by hand. Pages needs a public repository or a paid GitHub plan.

## Structure

- `src/sim`: physics without any display code (`machine` circuit, `engine` motion over time, `winding`, `electric` lessons)
- `src/scene`: procedural 3D geometry, one file per assembly
- `src/data`: part explanations and views in both languages
- `src/ui`: pages and controls

More: [MOTOR_MODEL.md](MOTOR_MODEL.md), [SIMULATION_ASSUMPTIONS.md](SIMULATION_ASSUMPTIONS.md), [SOURCES.md](SOURCES.md).

## Not for real work

All motors are fictional. Do not use this simulator to design, select, wire, start or protect real equipment. It is not connected to any manufacturer.
