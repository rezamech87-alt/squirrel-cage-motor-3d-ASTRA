# Faults and monitoring

Code: `src/sim/faults.ts`, `signals.ts`, `alarms.ts`, `bearing.ts`

22 faults change the same motor model: supply, winding, rotor, bearings, cooling, load and drive. Each page entry shows signs, possible causes, and the values before and after.

| Sign | Typical meaning in the model |
| --- | --- |
| Vibration at 1 × speed | imbalance |
| 2 × speed | misalignment |
| 2 × supply frequency | winding fault, unequal voltages |
| Bearing frequencies | rolling bearing damage |
| Current at `(1 ± 2s) f` | broken rotor bars; only visible under load |

Bearing frequencies come from the geometry of size 6309: outer ring 3.04 and inner ring 4.96 times the speed. This agrees with the factors published by NTN.

**All signals are synthetic.** They are sums of sine waves with chosen amplitudes and reproducible noise, analysed with a real Fourier transform. Warning limits are teaching values, no protection settings and no limits from ISO 20816.

**Exchange.** The page About saves the present state as JSON (`motor-simulator/1.0`) with power, speed, torque, voltage, current, frequency, efficiency, temperatures, inertia, condition and fault. Units: W, rpm, N·m, V, A, Hz, °C, kg m². Gearbox, coupling, pump, fan, conveyor or other simulators can read it. Foreign files are checked field by field and refused with a reason.
