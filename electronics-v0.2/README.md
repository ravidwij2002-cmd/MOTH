# Inside MOTH • Electronics 0.2

An open-shell USB desk prototype with an IMU, local learned poses, optional camera, two optional range sensors and two green LEDs. Start with **Inside-MOTH.html** in desktop Chrome. It runs offline with WebGL 2. Open **Teach MOTH**, move the sliders or save four new examples. No hardware needed to simulate.

## Files

- **MOTH-Electronics.pdf** contains a scaled placement study, the full schematic on page 3, assembly steps, pose training and sources.
- **hardware/MOTH.kicad_pro** opens the KiCad project. Keep the local symbol library and sym-lib-table alongside it. The drawing represents only the connected pins of complete breakout modules. Pin names refer to board silk labels, not physical pad order. No copper layout, footprints, Gerbers or production housing are supplied.
- **hardware/MOTH-envelopes.step** contains nine named nominal box solids. **centers-mm.csv** and **layout.json** give the same data. The shell is an analytical reference ellipsoid in the viewer. J1–J3 are placeholders for later sensing experiments and have no wiring. U1–U4 are complete module envelopes. D1–D2 include proposed eye carriers. The details drawn on the modules, the eye diffuser, apertures and wings are illustrative.
- **hardware/BOM.csv** lists the parts for this revision. **MOTH.xml** is the exported module netlist. **ERC.txt** is the KiCad rules report. A clean check does not verify physical behavior.
- **firmware/MothDesk** contains the microcontroller code. **app/** contains the source of the interactive guide. All assets needed to use it are embedded in Inside-MOTH.html.

## Board bring-up

1. Read pages 2–4 first. Start on an open fixture with U1, U2 and a USB data cable. Unplug before wiring. Use VIN on these breakouts and 3V3 from U1. Do not feed another supply. Do not use D7 for an external serial adapter.
2. Arduino IDE 2, additional board URL https://espressif.github.io/arduino-esp32/package_esp32_index.json . Install ESP32 by Espressif Systems 3.3.5. Select XIAO_ESP32S3, OPI PSRAM, native USB CDC On Boot enabled. Open firmware/MothDesk/MothDesk.ino with both headers in its folder. Verify and upload. The two optional features default off.
3. For each eye use a 560 Ω resistor in series. The number D1 on the LED is its component reference. XIAO pin D1 belongs to the lower range shutdown input. Observe LED polarity. The eye lights show simple binary patterns, not moving pupils.
4. To use both Pololu carriers install VL53L1X by Pololu 1.3.1 and change USE_RANGES to 1. For the onboard camera change USE_CAMERA to 1. Recompile and upload after each change. Camera acquisition begins at boot if enabled, remains local, and stops when powered down. No microphone, Wi-Fi, face ID or image recording. The range program uses short mode and treats invalid range statuses as faults.
5. For Web Serial close Serial Monitor first. From this extracted directory in Windows PowerShell run `py -m http.server 8000 --bind 127.0.0.1` or use python3 in place of py on Linux. Open http://127.0.0.1:8000/Inside-MOTH.html → Teach MOTH → Connect USB. Select only your MOTH board. Use Simulator to close the connection. Stop the local server with Ctrl+C. Serial Monitor at 115200 baud is an alternative.

## Learn on the device

Keep USE_CAMERA and USE_RANGES off for the first pose session. Keep the IMU level with +Z up and the board stable. Send one ASCII digit once per pose, using the buttons or Serial Monitor. Each successful command stores one centroid from eight consecutive unit acceleration vectors. Send 0 for level, 1 for left, 2 for right, 3 for forward nod. Send lowercase x to clear. The board learns your directions. Keep angles near 16 degrees, under 25 degrees, and distinct. Capture all four before classification. Avoid moving the board during capture. This detects a held orientation, never a sequence or a person's identity.

The board sends one object per line. Fields are v=1 (wire protocol), t in milliseconds, imu = [ax,ay,az,gx,gy,gz] in g and degrees/s, front and down in mm, card in [-1,1], and pet for the rule response. Null optional values are disabled. The strings "err" and "none" indicate read error or no red target respectively. Null IMU means invalid or late data. New fields are cue (-1 unknown, 0 to 3 learned label), eyes (bit 0 viewer left, bit 1 right), mask (one bit per trained class) and train (last training status). The UI shows the last command status until a new command. Training is volatile. USB status shows MCU commands, not physical LED feedback. No motors or closed-loop flight control.

Stability gates for training and recognition require 0.94–1.06 g, rotation below 6°/s, and Z/g greater than 0.90631. A capture fails if any of the eight unit vectors deviates by more than 0.05 from the first or the resulting mean direction is within 0.18 of another class. Distances are Euclidean chord lengths on a unit sphere. A new match needs a distance below 0.11. The classifier changes the lights only when the rule engine reports IDLE. The simulator uses ideal vectors and does not model noise or timed capture.

## Reproduce the checks

From the extracted folder, use Node 22+, Python 3, a C++17 compiler and KiCad 10. Run the optional geometry generator with CadQuery 2.7.0. The viewer rebuild reads hardware/layout.json. The script make_schematic.py generates a fresh set of IDs and overwrites the drawing, so use a separate copy for regeneration. No dependency installation is needed for the prebuilt HTML.

```sh
node --version
npm install
npm run build
g++ -std=c++17 tests/pet.cpp -o testpet && ./testpet
g++ -std=c++17 tests/cues.cpp -o testcues && ./testcues
python3 hardware/layout.py
kicad-cli sch erc -o hardware/ERC.txt hardware/MOTH.kicad_sch
kicad-cli sch export netlist --format kicadxml -o hardware/MOTH.xml hardware/MOTH.kicad_sch
python3 tests/check_net.py
npm install --no-save playwright
npx playwright install chromium
node tests/browser.cjs
arduino-cli compile --fqbn esp32:esp32:XIAO_ESP32S3:PSRAM=opi,CDCOnBoot=default firmware/MothDesk
```

All four optional-feature combinations compiled with Arduino-ESP32 3.3.5. Desktop checks exercised C++ logic, simulated poses, browser interactions, a mocked USB device, all ten electrical nets and idealized box geometry. Hardware has not been powered, assembled, calibrated or flight-tested.
