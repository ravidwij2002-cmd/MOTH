# MOTH · A folding-wing companion robot

Can a robot show curiosity with the same wings it would use to fly? MOTH explores that question with a simulated wing drive and a stationary companion that learns four poses.

![Animated 3D model opening its wings, hovering and landing](flight.gif)

**Design study by Ravi Dwij** · The animation shows a planned motion. Physical flight, autonomous following and onboard stabilization remain untested.

[Watch the 24-second film](flight-v0.3/MOTH-Flight.mp4) · [Browse the illustrated guide](images/README.md) · [See the original concept](images/concept.png)

## Try it without hardware

Choose an HTML file below. On GitHub, click **Download raw file** and open the saved file in desktop Chrome with WebGL 2. The simulations run offline.

| Open | First experiment | Source and notes |
| --- | --- | --- |
| [Flight lab](flight-v0.3/MOTH-Flight.html) | Pause **Drive** and drag the timeline to see how one motor moves two wings. | [Flight v0.3](flight-v0.3/) |
| [Inside MOTH](electronics-v0.2/Inside-MOTH.html) | Inspect the sensor positions, then try **Teach MOTH** with the sliders. | [Electronics v0.2](electronics-v0.2/) |
| [Companion bench](software-v0.1/MOTH-Bench.html) | Compare **Near hand** and **Stale data** to see how the response changes. | [Software v0.1](software-v0.1/) |

## How the wings move

| Folded at rest | Opening the wings |
| --- | --- |
| ![Folded wings](images/shot0.jpg) | ![Wing deployment](images/shot1.jpg) |
| **Sweep from above** | **Pitch reversal** |
| ![Wing sweep](images/shot3.jpg) | ![Membrane changing angle](images/shot4.jpg) |

A rotating crank pin slides in a slot. The slot lets the pin move sideways while the yoke travels back and forth. The yoke turns two gears in opposite directions, sweeping the wings together. Each wing extends 125.4 mm from shoulder to tip. The simulator prescribes the twist at each reversal. The physical hinge still needs testing.

[![Overhead view of the crank, yoke and mirrored gears](images/drive.jpg)](images/flight-3.png)

[One wingbeat in four frames](images/flight-2.png) · [Linkage diagram](images/flight-3.png) · [Motion equations](flight-v0.3/src/model.mjs)

## Would it lift its own weight?

At **30 g**, the design needs **0.294 N** of upward force to hover. The baseline model gives about **0.300 N** at 24 wingbeats per second with an assumed coefficient of 1.30. Adding just **1 g** raises the requirement to **0.304 N**, enough to reverse the result. No prototype has been weighed or flown.

| Mass allocation | Target | What it covers |
| --- | ---: | --- |
| Electronics | 10 g | 6.7 g of published module masses plus 3.3 g for wiring, drivers, eyes and reserves |
| Battery | 5 g | Power source allowance |
| Motor and transmission | 6.5 g | Motor, gears and yoke |
| Wings and joints | 4 g | Membranes, spars, hinges and locks |
| Body and fasteners | 4.5 g | Frame, feet, skin and attachments |

![Simulated room with a tabletop and boundaries](images/room.jpg)

Try **Room test → Baseline**, add 1 g, then reset and compare **Crosswind** and **Thin air**. A draft changes sideways drift. Lower density reduces the modelled wing force. The simulation starts 25 cm above the table and stops at a boundary or after four seconds. The bank angle is fixed.

[Mass spreadsheet](flight-v0.3/mass-budget.csv) · [Environment comparison](images/flight-6.png) · [Full propulsion report](flight-v0.3/MOTH-Propulsion.pdf)

## Inside the body

[![Two views of the module positions and their dimensions](images/inside-2.png)](electronics-v0.2/hardware/centers-mm.csv)

| Module | Proposed location | Purpose |
| --- | --- | --- |
| XIAO ESP32S3 Sense | Upper front, camera facing out | Runs the desk firmware and can detect a red card locally |
| LSM6DSOX | Level behind the controller | Measures acceleration and rotation. Gravity gives a reference for held poses. |
| Two VL53L1X modules | One below the face, one under the belly | Measure forward clearance and distance to the surface below |
| Two green LEDs | Either side of the face | Signal attention and learned poses |

The range sensors and camera are optional and disabled by default. The CAD file shows space reserved for components. The drawings do not establish cable clearance or a production PCB layout.

[![KiCad schematic for the stationary prototype](images/inside-3.png)](electronics-v0.2/hardware/Drawing.pdf)

[Parts list](electronics-v0.2/hardware/BOM.csv) · [STEP model](electronics-v0.2/hardware/MOTH-envelopes.step) · [KiCad project](electronics-v0.2/hardware/) · [Assembly guide](electronics-v0.2/MOTH-Electronics.pdf)

## What MOTH learns

Teach the device level, left tilt, right tilt and a forward nod. For each pose, the firmware averages eight normalized acceleration readings. Once all four examples are stored, it compares a new reading with the closest example. If the match is poor, the pose stays unknown. The examples disappear when power is removed.

![Pose training and eye responses](images/inside-5.png)

A separate rule checks the sensor state before a pose can light the eyes. For example, an invalid reading takes priority over a learned tilt. This is local orientation classification. It does not identify faces or infer emotions.

[Pose classifier](electronics-v0.2/firmware/MothDesk/Cues.h) · [Response rules](electronics-v0.2/firmware/MothDesk/Pet.h) · [Software guide](software-v0.1/MOTH-Guide.pdf)

## Reproduce the checks

From the repository root with Node.js 22+ and Python 3 installed, run

```sh
node flight-v0.3/tests/check.mjs
python3 electronics-v0.2/tests/check_net.py
node software-v0.1/test.js
node software-v0.1/tests/serial.js
```

These checks cover the equations, electrical connections in the exported netlist, companion logic and sample packets. The next physical experiment is a restrained measurement of lift, electrical power and vibration. [See the proposed tests](images/flight-8.png).

## Original motion study

[Interactive model](PETRONE-Moth.html) · [22-second video](PETRONE-Flight.mp4) · [Eight annotated stills](PETRONE-Views.zip) · [Rendering source](source/)

![Six proposed flight poses](images/sequence.png)

The two concept boards are AI-generated illustrations. The animation and simulation frames come from the 3D models. See the [complete illustrated guide](images/README.md) for all 21 report pages and the motion gallery.

[Hovering aerodynamics](https://pubmed.ncbi.nlm.nih.gov/15973407/) · [Folding-wing research](https://www.nature.com/articles/s41586-024-07755-9) · [Three.js license](THREE-LICENSE.txt)
