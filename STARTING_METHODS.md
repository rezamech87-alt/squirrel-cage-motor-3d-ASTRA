# Starting methods

Code: `src/sim/engine.ts`. Page: Starting methods.

| Method | What the model does |
| --- | --- |
| Direct | full voltage at once |
| Star-delta | winding voltage divided by √3, line current and torque one third; change to delta at an adjustable speed, or after 12 s |
| Soft starter | voltage ramp from an adjustable value to 100 %, constant frequency, then bypass |
| Converter | frequency ramp with current limit, see [VFD_MODEL.md](VFD_MODEL.md) |

Calculated for the 15 kW motor with the preset inertia of each load. Pump and fan at 80 %, conveyor at 100 % load.

| Method | Load | Highest line current / rated | Time s | Rotor heat kJ |
| --- | --- | --- | --- | --- |
| Direct | pump | 7.8 | 0.1 | 2.3 |
| Direct | fan | 7.8 | 1.1 | 21.2 |
| Direct | conveyor | 7.8 | 0.7 | 15.0 |
| Star-delta | pump | 2.6 | 0.4 | 2.8 |
| Star-delta | fan | 3.9 | 4.0 | 25.7 |
| Star-delta | conveyor | 7.8 | 12.7 | 137.9 |
| Soft starter | pump | 3.1 | 1.7 | 4.7 |
| Soft starter | fan | 4.1 | 3.7 | 24.5 |
| Soft starter | conveyor | 6.3 | 5.5 | 71.1 |
| Converter | pump | 0.8 | 4.9 | 0.4 |
| Converter | fan | 1.2 | 4.9 | 1.1 |
| Converter | conveyor | 1.1 | 4.9 | 2.5 |

The loaded conveyor shows the limit of star-delta: the motor stands still in star for 12 s, heats up and then starts directly in delta. The table runs without protection, which would normally stop such a start.

Not modelled: switching transients, the phase position when star-delta changes over, grid voltage drop, thyristor waveforms.

Star-delta is only offered at 400 and 690 V, because the winding must be made for delta at the line voltage.
