# Heat and cooling

Code: `src/sim/thermal.ts`. Pages: Cooling and heat, Insulation, Loads and efficiency.

Two bodies, winding and frame, plus a slow bearing temperature.

- Winding: receives stator copper losses, 60 % of iron losses and half of the rotor and additional losses.
- Frame: receives the rest and gives it to the coolant. With IC81W the coolant is water, otherwise the surrounding air.
- At rated load the winding is 75 K and the frame 45 K above the coolant. These are chosen teaching values.
- Time constants for 15 kW: 7 minutes for the winding, 40 minutes for the frame, longer for larger motors.

| Cooling | Heat transfer in the model |
| --- | --- |
| IC411, IC01, IC611 | `0.15 + 0.85 r^0.7`, with r as relative speed |
| IC416 | constant, independent of motor speed |
| IC81W | inner fan as above; 20 % without water |
| blocked fan cover | 64 % less |

Warnings appear at 125 °C and 145 °C; the motor is stopped at 165 °C. Insulation life follows the rule of thumb that 10 K less doubles it.

Heating can run 60 times faster than time, because it takes hours in reality. A start keeps its true duration.

Not modelled: hot spots, temperature effect on resistance, altitude, radiation, heat from harmonics. The winding temperature is an average, not the hottest place.
