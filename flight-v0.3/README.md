# PETRONE MOTH • Flight study 0.3

Open MOTH-Flight.html directly in a modern browser with WebGL 2. It embeds Three.js and all of the geometry. The standalone HTML needs no network. The MP4 gives a 24-second silent tour with captions. Read MOTH-Propulsion.pdf for the full mass breakdown, sources, scaled packaging study and limitations. The PDF shoulder housings are a proposed change, not part of the simulator's mass assumption.

## Explore

1. Select Wingbeat and Top. Pause and move the time slider. Inspect the membrane flip as the wing reverses. Slow animation shows kinematics, not an actual 24 Hz playback.
2. Select Drive. The pin slides freely along the slot. The yoke translates, driving mirrored pinions. The diagram shows an ideal linkage. It does not resolve physical tooth contact, side loads, motor placement, the fold actuator or interference. Dark markers on the wings show a fold joint at 46% span. The open wing length is 125.4 mm from shoulder to tip.
3. In Room test, compare Baseline, Crosswind, Thin air and PLA shell. Set bank to 8 degrees. Examine drift. The body starts at rest 25 cm above a tabletop. Each preset restores all inputs, including the mass fields. The time slider covers four simulated seconds with early termination at the test boundary.
4. Type measured gram values into the mass table when available. Export CSV to preserve the inputs before resetting. The editable source table is in src/model.mjs. The root CSV is a snapshot. All 15 rows count toward total mass. Only the first three rows start from published masses. No actual MOTH assembly has been weighed.

## Model

The original geometry is scaled to 44 mm per unit. For fractional span u, the flat chord in mm is 44 (0.07 + 1.08 sin(πu)^0.68). A midpoint sum over 4096 strips per side supplies the area and second moment about both wing roots. The effective coefficient C is adjustable and uncalibrated. The model treats mean force as fixed for the duration of a room run. It does not infer a real coefficient from the pictures.

For damped body translation, the force of the air is 0.5 ρ CdA |vrel| vrel, with an assumed lumped CdA of 0.003 m² and vrel = (draft − vx, −vy). There is no independent steering or attitude simulation. A fixed bank is imposed. The model has no ground effect, aerodynamic coupling to gusts, fluid solver, structural analysis, collision response, controller, voltage sag or power cap. The wing's translation and twist are kinematic targets and do not determine the unknown C.

The inertial illustration assumes half of the 2.6 g wing allocation on each side, distributed as area. Estimated inertia per wing is (pair mass / 2) times the squared effective radius. Peak root torque equals that inertia times the peak angular acceleration. No-recovery cycling power is the pair's peak kinetic energy times twice the frequency. This is a sensitivity calculation, not measured electrical consumption.

## Code

- src/model.mjs implements the physical approximations, dimensions and mass table.
- src/world.js contains the procedural 3D assembly, linkage and room.
- src/main.js handles the controls and the simulated time steps.
- src/index.html and src/build.cjs create the offline viewer.
- tests/check.mjs checks integration, kinematics and room limits. tests/browser.cjs checks the UI with Chromium.
- render/ contains the original movie scene generator. It uses a 1280 × 720 canvas and headless WebGL 2.

Run from this directory with Node.js 22+ for development. For rendering you also need FFmpeg with libx264.

```sh
npm install
npm run build
node tests/check.mjs
npm install --no-save playwright
npx playwright install chromium
node tests/browser.cjs
node render/export.cjs
```

The movie reproduction script creates frames in render/frames and saves a separate movie under render/. Source motion and finished film are both included. There are no hardware commands. The electronics desk prototype remains separate.
