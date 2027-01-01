# Converter model

Code: `src/sim/drive.ts`, `src/sim/engine.ts`. Page: Frequency converter.

- **Voltage** rises with frequency up to 50 Hz and stays constant above. At low frequency the resistive drop is compensated, otherwise the flux would collapse.
- **Above 50 Hz** flux falls with 1/f, continuous torque with 1/f and breakdown torque with 1/f². Frequency range 5 to 87 Hz, limited by a maximum speed for each pole number.
- **Ramp and current limit.** When the current limit is reached, the frequency stops rising until the motor follows.
- **Control.** U/f leaves the slip uncorrected. Vector control without encoder corrects 90 % of it, with encoder all of it. The response curves to a load step are shapes without drive data.
- **DC link.** Mean voltage of the six-pulse rectifier `3√2/π · U`.
- **Medium voltage.** Stepped voltage of a converter with several cells per phase, and its deviation from a sine.
- **Efficiency** of the drive: constant 97 %, assumed.

The motor itself sees a pure sine in the model. Extra losses from harmonics, voltage peaks on long cables and bearing currents are explained in the app but not calculated.
