# Assumptions and limits

**Electrical**
- Stiff grid, pure sine, no voltage drop
- Settled circuit at every moment: no peaks right after switching
- No saturation in the circuit and no effect of temperature on resistance
- Only 4-pole motors were compared with data sheets. Other pole numbers, cage designs and ratings between the four motors are scaled.
- 1,250 kW: the current is 1 % above the data sheet. The printed values there disagree with each other by about 1.7 %.

**Mechanical**
- One rigid turning mass, no twisting of shaft or coupling
- Bearing life only from load, without lubrication, dirt or bearing currents
- Shaft check without notch factors and fatigue

**Heat**
- Two bodies with chosen temperature rises, see [THERMAL_MODEL.md](THERMAL_MODEL.md)

**3D picture**
- Frame 160L in true scale, including the 0.5 mm air gap. Larger motors reuse these proportions.
- Insulation is drawn thicker than in reality, so that it can be seen.
- Original design with typical features, not a copy of a product
- Rotor and field turn slowly. The displayed speed is the true one.
- The terminal box is a learning picture, not a wiring plan.

**Invented values**
- Vendors, offers, nameplates, fault strengths, vibration levels, warning limits, load factors, drive efficiency

**Not included**
- Finite elements, transient circuit, harmonics, noise, critical speeds of large rotors, seismic loads, certificates, prices
- CAD files. The machine-design method was applied inside this project: dimensions, electromagnetic loading, weights, shaft and bearings were calculated. No separate CAD model, tolerance drawing or STEP file exists.
