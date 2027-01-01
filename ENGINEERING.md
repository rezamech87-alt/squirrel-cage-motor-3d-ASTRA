# Engineering overview

The 15 kW, 4-pole, 400 V motor of frame size 160L is drawn in detail. All other ratings use the same model with scaled values. SI units are used internally; speed is shown in rpm.

## Basic equations

| Quantity | Equation |
| --- | --- |
| Synchronous speed | `ns = 120 f / poles` |
| Slip | `s = (ns − n) / ns` |
| Rotor frequency | `f2 = abs(s) f` |
| Torque | `T = P / (2π n / 60)` |
| Three-phase input | `P = √3 U I cos φ` |
| Rated current | `I = P / (√3 U η cos φ)` |
| Run-up | `J dω/dt = T(motor) − T(load)` |
| Energy balance | input = copper + iron + rotor + friction + additional losses + shaft power |

## Comparison with published motors

Data sheet / simulator, 4 poles, 50 Hz. The circuit was fitted to these values, so this shows the quality of the fit. It is not an independent proof.

| Motor | Speed rpm | Current A | cos φ | Efficiency % | Starting current | Starting torque | Breakdown torque |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TECO, 160L, 15 kW | 1470 / 1470 | 27.3 / 27.3 | 0.86 / 0.86 | 92.1 / 92.1 | 7.8 / 7.8 | 2.2 / 2.2 | 3.0 / 3.0 |
| UM3C, 280M, 90 kW | 1485 / 1485 | 155 / 155.0 | 0.88 / 0.88 | 95.2 / 95.2 | 6.9 / 6.9 | 2.0 / 2.0 | 2.3 / 2.3 |
| WEG W60, 450C, 1,250 kW | 1490 / 1490 | 145.4 / 146.8 | 0.85 / 0.86 | 95.7 / 95.7 | 5.2 / 5.2 | 0.7 / 0.7 | 2.2 / 2.3 |
| WEG W60, 560C, 5,000 kW | 1485 / 1485 | 558.5 / 559.7 | 0.89 / 0.89 | 96.7 / 96.6 | 5.0 / 5.0 | 0.6 / 0.6 | 2.0 / 2.0 |

Starting values are multiples of the rated value. Only 4-pole motors were compared. Other pole numbers follow scaling rules.

## Does the drawn motor fit its rating?

Calculated from the dimensions in `src/scene/dims.ts` (page "Design check", code `src/sim/design.ts`).

| Quantity | Result | Reference | |
| --- | --- | --- | --- |
| Air gap | 0.50 mm | 0.46 mm from a textbook rule | fits |
| Flux density, air gap | 0.74 T | 0.7 to 0.9 T | fits |
| Flux density, teeth | 1.58 T | below 1.8 T | fits |
| Flux density, yoke | 1.58 T | 1.3 to 1.5 T | too high |
| Current per bore length | 26 kA/m | 30 to 65 kA/m | low |
| Current density, copper | 4.0 A/mm² | 4 to 7 A/mm² | fits |
| Winding resistance per phase | 0.63 Ω | 0.53 Ω in the circuit | 19 % apart |
| No-load current | 11.1 A | 10.0 A in the circuit | 11 % apart |
| Weight | 157 kg | 145 kg for the TECO motor | 8 % apart |
| Rotor inertia | 0.094 kg m² | 0.114 kg m² for a comparable motor | 18 % apart |

The limits were not changed to make a value pass. The deviations stay visible in the app.

## Dimensions of frame 160L

Shaft height 160 mm, feet 254 × 254 mm, C 108 mm, shaft end 42 × 110 mm, key 12 × 8 mm, flange with a 300 mm bolt circle, bearing size 6309 with 8 balls of 17.462 mm.

## Who should review it

This is a learning concept. Nothing here replaces the work of a qualified engineer, a finite element calculation, a type test or the data of a manufacturer.
