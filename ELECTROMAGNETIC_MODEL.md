# Magnetic field picture

Code: `src/scene/FieldOverlay.tsx`, `src/sim/winding.ts`, `src/sim/design.ts`

- The stator winding has 36 slots in the 4-pole motor. Each phase has 3 slots per pole. The slot currents follow the true phase position of the three currents.
- The lines show the fundamental wave `B(α, t) = B̂ cos(p α − ω t)`, with p as the number of pole pairs, for smooth iron. They turn at the calculated synchronous speed, divided by the slow-motion factor.
- The rotor turns at the calculated rotor speed with the same factor. So the slip seen in the picture is the true slip.
- Rotor currents and forces follow the slip and the phase lag `atan(s X2 / R2)` from the circuit.
- Blue and red mark the poles.

**This is a conceptual picture and no finite element result.** Slot harmonics, saturation, end leakage and local field peaks are not shown.

The design check estimates flux densities from the flux per pole, `Φ = E / (4.44 f N kw)`, and the iron cross-sections. Saturation is only included as a fixed factor of 1.5 on the magnetising current.

Rotor bar numbers are checked against common rules for slot combinations (`slotRule`).
