# Rocket engine, taken apart

An interactive 3D website about the RS-25, the engine of the Space Shuttle and NASA's SLS Moon rocket.

**Open it:** https://sih-shad.github.io/rocket_simulator_web/

## What is inside

- **Take apart:** pull the engine open with a slider, down to the shafts and turbine wheels, and click any part.
- **Propellant flow:** follow hydrogen, oxygen and hot gas, move the throttle, and play the five-second start.
- **Flight:** a cutaway rocket from launch to orbit, with draining tanks and live engine readings.
- **Engine computer:** the 20 ms control loop, and a lab where you inject faults and watch the computer react.

## Run it on your computer

Double-click `index.html`. There is nothing to install or build.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page layout, styles and text |
| `model.js` | Engine numbers, start sequence and ascent simulation |
| `parts.js` | Text for every part |
| `kit3d.js` | Shared 3D helpers |
| `engine3d.js` | The 3D engine |
| `apart.js`, `flow.js`, `flight.js`, `computer.js` | One file for each section |
| `lib/three.min.js` | three.js 0.147.0 (MIT license) |

Sources, and what is simplified, are listed at the bottom of the page. This is an independent learning project, not affiliated with NASA or L3Harris.
