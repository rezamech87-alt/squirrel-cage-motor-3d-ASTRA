# Squirrel-Cage Motor Engineering Simulator

A 3D simulator that explains squirrel-cage induction motors, from the first idea of a turning field to motor selection and fault finding. In English and German, for beginners and engineers. Developed by Reza Mardani.

**[Open the simulator](https://rezamech87-alt.github.io/squirrel-cage-motor-3d-ASTRA/)**

![Complete motor](docs/screenshots/motor.png)

## What is inside

| Area | Content |
| --- | --- |
| 3D motor | Seven constructions from 7.5 kW low voltage to 5 MW medium voltage. 16 views: complete, transparent, sections, exploded, field, cooling, torque flow and more. Every part can be clicked, isolated and hidden. |
| How it works | Electricity, rotating field, speed and poles, torque and current, equivalent circuit |
| Starting and drives | Direct, star-delta, soft starter and frequency converter side by side; low and medium voltage |
| Construction | Cooling, insulation, bearings and mounting, protection, design check |
| Selection | Loads and efficiency, nameplate, inquiry with three invented offers, replacement, calculators |
| Condition | 22 faults, monitoring with spectra, test bench |
| Lessons | 31 lessons with 3D scene, diagram, worked example and quiz. Progress stays in the browser. |

The picture runs in slow motion. The true speed is always shown next to it. All graphs, numbers and animations use the same simulation state.

## Open it

Node 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address shown in the terminal. For the finished version run `npm run build` and `npm run preview`.

## Checks

| Command | Checks |
| --- | --- |
| `npm test` | physics, geometry, texts, import and export |
| `npm run build` | types and production build |
| `npm run e2e` | the built app in a browser. Run the build first, and `npx playwright install chromium` once. |

Results: [TEST_RESULTS.md](TEST_RESULTS.md)

## GitHub Pages

`.github/workflows/pages.yml` publishes the app, but only when it is started by hand:

1. In the repository open Settings, Pages, and set Source to "GitHub Actions".
2. Open Actions, "Publish on GitHub Pages", Run workflow.

Pages needs a public repository or a paid GitHub plan.

## Documents

[User guide](USER_GUIDE.md) · [Architecture](ARCHITECTURE.md) · [Engineering overview](ENGINEERING.md) · [Magnetic field](ELECTROMAGNETIC_MODEL.md) · [Motor model](INDUCTION_MOTOR_MODEL.md) · [Starting](STARTING_METHODS.md) · [Converter](VFD_MODEL.md) · [Low and medium voltage](LV_AND_MV_MOTORS.md) · [Heat](THERMAL_MODEL.md) · [Selection](MOTOR_SELECTION.md) · [Monitoring](CONDITION_MONITORING.md) · [Assumptions and limits](SIMULATION_ASSUMPTIONS.md) · [Sources](SOURCES.md) · [Progress](PROGRESS.md)

## Notice

**Educational simulator — not for actual motor design, equipment selection, electrical installation, commissioning or safety-system design.**

The motors are fictional. Four published motors were used to check the model. The project is not connected to any manufacturer.
