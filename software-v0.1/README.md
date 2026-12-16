# PETRONE MOTH • Companion bench v0.1

Indoor, stationary engineering prototype for Ravi Dwij. Start with **MOTH-Bench.html**. The build guide is **MOTH-Guide.pdf**. This package has no motor commands or flight controller.

## First five minutes

1. Open the standalone HTML in your desktop browser. Try **Look left**, **Near hand**, **Low charge** and **Stale data**. Reset restores a centered simulated card.
2. Select **Sample replay** for a repeating synthetic device stream. It runs the same packet parser used for USB. All 150 generated records are also in `examples/demo.ndjson`. The built-in replay uses the generator, not the disk file.
3. Return to **Simulator**, select **Use webcam** and move a single red object in front of a plain wall. Stop the camera when finished. Selecting a preset or switching modes stops the webcam. Board camera operation is controlled separately at compile time.
4. For Web Serial or camera permissions, serve this extracted folder locally. In PowerShell, in this folder, run `py -m http.server 8000 --bind 127.0.0.1` (on Linux/macOS use `python3` in place of `py`). Visit [the local bench](http://127.0.0.1:8000/MOTH-Bench.html) in desktop Chrome. Ctrl+C stops the server.
5. Connect USB only after checking the pin map and uploading the sketch. Choose the board in the browser. The serial monitor must be closed. The dashboard reads data only.

## Source tour

| File | Role |
|---|---|
| firmware/MothDesk/MothDesk.ino | Arduino setup, IMU registers, optional pair of range sensors and onboard camera, USB output |
| firmware/MothDesk/Pet.h | Embedded decision logic and RGB565 red detector, no Arduino dependency |
| lab.html + bench.css + bench.js | Editable dashboard, webcam access, Web Serial, interaction, SVG |
| core.js | Simulator policy and browser RGBA color detector |
| serial.js | USB schema, line handling, computed display metrics and replay generator |
| build.js | Bundles browser source into MOTH-Bench.html without network access |
| rig.py | Offline time-weighted lift and power analysis, independent of the USB feed |

## Firmware build

Use Arduino IDE 2 with ESP32 by Espressif Systems 3.3.5. Board **XIAO_ESP32S3**, OPI PSRAM, USB CDC On Boot enabled. Install **VL53L1X by Pololu 1.3.1** for the optional pair. No Adafruit library required. See the PDF before wiring. Open `firmware/MothDesk/MothDesk.ino` and leave both USE flags at 0 for your first test. Recompile and re-upload whenever you change them.

Equivalent CLI commands with Arduino CLI, starting from the extracted project directory.

```sh
arduino-cli core update-index --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core install esp32:esp32@3.3.5 --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli lib install VL53L1X@1.3.1
arduino-cli compile --fqbn esp32:esp32:XIAO_ESP32S3:PSRAM=opi,CDCOnBoot=default firmware/MothDesk
```

## Device protocol v1

One UTF-8 JSON object per line, 115200 baud. Approximate 100 ms cycle. This logger does synchronous reads, discards samples on slow cycles over 200 ms, and has no hard timing guarantee.

```json
{"v":1,"t":1200,"imu":[0,0,1,0,0,0],"front":null,"down":null,"card":null,"pet":"IDLE"}
```

- `t` is the board millisecond clock modulo 2^32 at packet creation. A restart can require disconnect and reconnect.
- `imu` contains ax, ay, az in g then gx, gy, gz in degrees per second. Null means missing or invalid.
- `front` and `down` are integer mm. Null means disabled. The string "err" marks invalid range.
- `card` is a normalized horizontal position, −1 left and +1 right. Null means camera disabled. "none" means no qualifying red area. "err" signals camera error.
- `pet` is the board's expression. The USB display checks structure and timing and can override errors. It cannot verify packet authenticity or detect a frozen sensor that produces plausible readings with advancing timestamps. The 450 ms browser timeout measures receipt age, not end-to-end sensor latency.
- Manual controls are a separate simulation. The simulator adds imagined battery, RPM, link and surface conditions, and uses signed tilt. No fake inputs are added to USB readings. There is no physical display driver.

## Development and reproduction

From the project directory, with modern Node.js, Python 3 and a C++17 compiler installed, run the commands below. Playwright and its Chromium install are needed only for the last browser test.

```sh
node build.js
node test.js
node tests/serial.js
g++ -std=c++17 -Wall -Wextra -Werror tests/pet.cpp -o pet-test
./pet-test
python3 -B -m unittest discover -s tests
python3 rig.py examples/synthetic.csv --mass-g 30
npm install --no-save playwright
npx playwright install chromium
node tests/browser.cjs
```

On Windows use py in place of python3 and run the compiled test executable in your shell. Set CHROME to use an existing Chromium executable. Browser tests use a synthetic camera and a mock serial port.

## What was checked

The four flag combinations compiled for the selected board. C++ checks cover expressions and camera pixels. JS checks cover simulation, v1 parsing and replay. Python checks cover sampling and bad data. Chromium exercised the UI with fake media and mock USB, including stale data and recovery. No electronics were connected or flashed. Sensor timing, calibration, physical camera color and orientation, fit, power and flight remain unverified.

## Rig data

CSV columns are time_s, lift_N, volts_V, current_A. Synchronize measurements, tare the fixture, use an appropriate calibrated measurement bandwidth, and select a steady interval spanning complete wing cycles. Dropouts are not detected automatically. Inspect timestamps for gaps before analysis. The example is fabricated to test arithmetic. A 30 g example gives mean lift 0.24 N, power 2 W and a ratio around 0.8155. This says nothing about actual MOTH performance.
