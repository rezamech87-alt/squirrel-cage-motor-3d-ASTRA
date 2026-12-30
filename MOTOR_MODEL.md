# Motor model

Code: `src/sim/machine.ts` (circuit) and `src/sim/engine.ts` (motion). Tests: `tests/sim.test.ts`.

## Circuit

Single-phase equivalent circuit of the induction machine in star-equivalent values, with iron loss resistance and magnetising reactance in parallel to the rotor branch.

- Synchronous speed: `ns = 120 f / p` (p = number of poles)
- Slip: `s = (ns - n) / ns`; rotor frequency: `f2 = |s| f`
- Rotor branch: `R2 / s + j X2`, with `R2` including the external resistance of the slip-ring motor, referred to the stator
- Air-gap power: `Pag = 3 I2² R2 / s`; torque: `T = Pag / ωs`
- Rotor heat: `s Pag`; mechanical power: `(1 - s) Pag`

All reactances scale with frequency.

**Current displacement.** In the cage motor the bar resistance rises and its leakage falls with rotor frequency. The values are interpolated between a running and a locked-rotor value. The slip-ring motor has constant values.

**Pull-up saddle.** A 7th space harmonic adds a torque with its own slip `s7 = 1 - 7 (1 - s)`. It scales with the square of the stator current. Its size is chosen for illustration. It is part of the mechanical power balance, and the difference is booked as rotor heat.

**Losses.** Stator copper `3 I1² R1`, iron `3 E² / Rfe`, rotor, and friction and fan (30 % constant, 70 % with the square of speed).

## Motion

`J dn/dt` follows from motor torque minus friction minus load torque, in steps of 0.25 ms. The electrical side is taken as steady at each step.

Loads: constant torque, fan or pump (square of speed), and in advanced mode an overhauling load that drives the motor above synchronous speed.

## Supply

Ideal sine source. Voltage is proportional to frequency up to 50 Hz and stays at 400 V above.

## Reference values at 50 Hz, 400 V, 4 poles

| | Cage | Slip-ring, no external resistance |
| --- | --- | --- |
| Rated power | 15 kW | 15 kW |
| Starting current / rated | 6.4 | 5.7 |
| Starting torque / rated | 2.33 | 0.75 |
| Breakdown torque / rated | 3.11 | 2.91 |

Cage motor in addition: 1,467 rpm, 27.1 A, efficiency 92.3 %, pull-up torque 1.88 × rated, no-load current 0.38 × rated. All values are fictional training values that result from the circuit. They were not taken from a catalogue.
