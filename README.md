# Kinetic Tachometer

A lightweight browser game built with plain HTML, CSS, JavaScript, and Canvas.
The kinetic sculpture features a pair of gear-coupled flywheels on a shared shaft. Adjusting one transfers momentum to its partner, and both wheels load the drive system.

## Run

Open `index.html` in a modern browser. No build step or dependencies are required.

## Main menu

- **Play** starts a wind-powered Canvas run with the selected level.
- **Level Selection** offers Level 1 (untimed guided workshop), Standard (35 seconds), Endurance (45 seconds), and Time Attack (25 seconds).
- **How to Play** shows the controls and objective.
- **Settings** lets you change the instrument accent and reduce animation.

## Controls

- Hold **W** or **Up Arrow** (or hold **Catch the Wind**) to build wind pressure and shaft speed.
- Hold **S** or **Down Arrow** (or hold **Brake Shaft**) to reduce shaft speed; momentum carries through a smooth coast.
- Use **− / +** below each RPM gauge to trim its wheel by 5 RPM (**A/D** for brass, **J/L** for patina).
- Trimming one wheel transfers torque through the shared shaft, nudging the other wheel and loading the common drive.
- Keep both wheels in the **30–60 RPM** safe band while catching wind to charge the core.
- Exceeding **70 RPM** on either wheel immediately ends the run; the red gauge and warning identify the overspeed.
- Press **Space** (or click **Pulse the Core**) while aligned and with enough pressure for an energy burst.
- Fill the aether core before your selected level's timer expires.
