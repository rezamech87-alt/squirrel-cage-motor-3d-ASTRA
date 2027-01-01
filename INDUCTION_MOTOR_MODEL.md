# Motor model

Code: `src/sim/machine.ts` (circuit), `src/sim/engine.ts` (motion). Tests: `tests/sim.test.ts`.

## Circuit

One phase in star-equivalent values: stator branch `R1 + jX1`, in parallel iron resistance and magnetising reactance, rotor branch `R2/s + jX2` referred to the stator. Written with admittances, so that slip zero needs no division.

- Air-gap power `Pag = 3 E² Re(Y2)`, torque `T = Pag / ωs`
- Rotor heat `s Pag`, mechanical power `(1 − s) Pag`
- Reactances scale with frequency

**Current displacement.** Rotor resistance and leakage move between a running and a locked value with the root of the rotor frequency. The four cage designs (aluminium, copper, deep bar, double cage) differ by factors on these values.

**Dip at low speed.** A 7th field harmonic adds a torque with its own slip `s7 = 1 − 7(1 − s)`. Its size is illustrative.

**Losses.** Stator copper `3 I1² R1`, iron `3 E² / Rfe`, rotor, friction (30 % constant, 70 % with the square of speed) and additional losses with the square of current. Input power equals the sum of all parts; a test checks this.

**Unequal voltages and a lost phase.** Positive and negative sequence circuits are combined. With one phase open they lie in series.

## Fit to real motors

The values come from a search that fits the circuit to four published data sheets: speed, current, power factor, efficiency at three loads, starting current, starting torque, breakdown torque (`tools/fit.ts`). Between 15 kW, 90 kW, 1.25 MW and 5 MW the values follow power laws. At 7.5 kW the first power law is extended below its range. Results: [ENGINEERING.md](ENGINEERING.md).

Assumed, not fitted:
- magnetising reactance factors for other pole numbers (2: 1.2, 6: 0.8, 8: 0.66, 10: 0.57, 12: 0.5)
- inertia with (poles / 4)^1.5
- inertia of the 90 kW motor (1.3 kg m²)
- factors of the copper, deep-bar and double cage

| 15 kW, 50 Hz | rpm | A | N·m | cos φ | η % |
| --- | --- | --- | --- | --- | --- |
| 2 poles | 2940 | 26.7 | 49 | 0.89 | 91.3 |
| 4 poles | 1470 | 27.3 | 97 | 0.86 | 92.1 |
| 6 poles | 980 | 28.6 | 146 | 0.82 | 92.1 |
| 8 poles | 735 | 30.1 | 195 | 0.78 | 92.0 |
| 10 poles | 588 | 31.6 | 244 | 0.75 | 91.8 |
| 12 poles | 490 | 33.2 | 293 | 0.71 | 91.5 |

Real motors with many poles usually have a lower efficiency and a larger frame than this scaling suggests.

## Motion

The speed follows from motor torque minus load torque in fixed steps of 0.5 ms, independent of the frame rate. The electrical side is treated as settled at each step, so the short current and torque peaks right after switching are missing.
