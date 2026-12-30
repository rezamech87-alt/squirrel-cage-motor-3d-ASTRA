# Assumptions and limits

**Electrical**
- Balanced sinusoidal supply without voltage drop or harmonics
- Steady-state circuit at every moment: the short current and torque peaks right after switching are missing
- No saturation and no temperature effect on resistance
- One fictional frame size. Power falls with rising pole number.
- No protection device. A real motor would be switched off long before some states that can be held here.
- The simulator stops the motor at a fictional maximum speed for each pole number

**Magnetic field picture**
- Contour lines of one space harmonic in smooth iron, turning at the calculated speed. Not a finite element result.

**3D motor**
- Original design with typical proportions, not a copy of a product
- The air gap is drawn about twice as wide as in reality; insulation is thicker than in reality
- Rotor and field turn slowly in the picture. The displayed speed is the true one.
- The terminal box is a learning picture, not a wiring plan
- In section views the rotor leads inside the hollow shaft are left out

**Lessons**
- The pulse pattern has 15 pulses per cycle. Real converters switch far more often.
- The voltage table compares currents for equal power. Not every combination shown is built.
