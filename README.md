# Kinetic Tachometer

A lightweight browser game built with plain HTML, CSS, JavaScript, and Canvas.
The kinetic sculpture features a pair of gear-coupled flywheels on a shared shaft. Adjusting one transfers momentum to its partner, and both wheels load the drive system.

## Run

Open `index.html` in a modern browser. No build step or dependencies are required.

## Main menu

- **Play** starts a wind-powered Canvas run with the selected level.
- **Level Selection** offers Level 1 (guided 75-second workshop), Level 2 (45-second pressure finale), Standard (35 seconds), Endurance (45 seconds), and Time Attack (25 seconds).
- **How to Play** shows the controls and objective.
- **Settings** lets you change the instrument accent, reduce animation, and mute background music or effects independently.
- The in-run HUD shows the selected level, both RPM gauges, score, gravity direction, wind phase warnings, and live engine status. Gravity is fixed in modes without gravity shifts.

## Scoring

- Earn **10 points per second** while both flywheels are in the safe RPM band, or **2 points per second** while one is safe.
- Each successful core pulse adds **20 points per percentage point of charge** gained.
- A victory adds **25 points per second remaining**. Your final score appears on the trial report.

## Controls

- Hold **W** or **Up Arrow** (or **Catch the Wind**) to accelerate the shaft and both flywheels.
- Hold **S** or **Down Arrow** (or **Brake Shaft**) to reduce speed; momentum carries through a smooth coast.
- If wind and brake are held together, braking takes priority; pressure and core charge build only while the shaft is driven.
- Level 1 has a gentler drive response. Its 6-second gusts boost shaft acceleration; 4-second lulls weaken the drive and add shaft drag, gradually bleeding flywheel RPM. The wind panel warns when a lull is approaching.
- Level 2 starts with 45% wind pressure and cycles through 4-second surges and 4-second lulls. A visible band moves left to right across the flywheels: amber gusts boost the wheel they cross, while the orange stall front briefly drains momentum. The front begins off-screen and the HUD warns before a lull, leaving time to brake or trim.
- In Levels 1 and 2, each wind/brake activation, trim press, or valid pulse counts once; every fifth action rotates gravity 90° clockwise. The shifted gravity changes counterweight torque on the shared shaft and bends the aether-particle drift in that direction. Holding a control counts once, not every frame.
- Use **− / +** below each RPM gauge to trim its wheel by 5 RPM (**A/D** for brass, **J/L** for patina). A press adjusts immediately; holding a key or button repeats at a controlled pace until released. Key auto-repeat is ignored, and a held trim counts as one gravity action.
- Trimming one wheel transfers torque through the shared shaft, nudging the other wheel and loading the common drive.
- Align both tachometers with each wheel in the **30–60 RPM** safe band while catching wind to charge the core.
- Exceeding **70 RPM** on either wheel immediately ends the run; the red gauge and warning identify the overspeed.
- Press **Space** (or click **Pulse the Core**) while aligned and with enough pressure for an energy burst.
- Press **R** or the **↻** HUD button to instantly restart the current level. **R** also works from the result screen, and **Retry** restarts that same level; choosing a different level in the menu changes the next run.
- Fill the aether core before your selected level's timer expires. Winning Level 1 opens **Next Level — Finale**. Level 2 ends with a finale victory or a clear redline/time-expiry failure screen; both offer **Retry** and **Main Menu**.

## Audio

The soundtrack and effects are synthesized locally with the Web Audio API; no external audio files or network requests are used. The score is a low, pulsing electronic-steampunk loop, with effects for flywheel rotation, acceleration, redline warnings, gravity shifts, gusts, lulls, victories, and failures. Use the independent **Mute** switches in Settings to silence music or effects.
