"""Summarize synchronized, calibrated bench data. No external dependencies."""
import argparse
import csv
import math
from pathlib import Path


def summarize(rows, mass_g):
    if not math.isfinite(mass_g) or mass_g <= 0:
        raise ValueError("Mass must be positive in grams")
    force_area = energy = 0.0
    start = previous = None
    count = 0
    for row in rows:
        t, lift, volts, amps = [
            float(row[key]) for key in ("time_s", "lift_N", "volts_V", "current_A")
        ]
        if not all(map(math.isfinite, (t, lift, volts, amps))) or volts < 0 or amps < 0:
            raise ValueError("Invalid sample at row " + str(count + 2))
        power = volts * amps
        if previous is None:
            start = t
        else:
            t0, lift0, power0 = previous
            dt = t - t0
            if dt <= 0:
                raise ValueError("Timestamps must increase")
            force_area += dt * (lift + lift0) / 2
            energy += dt * (power + power0) / 2
        previous = (t, lift, power)
        count += 1
    if count < 2:
        raise ValueError("Supply at least two rows")
    duration = previous[0] - start
    weight = mass_g * 0.00981
    return dict(duration_s=duration, mean_lift_N=force_area / duration,
                mean_power_W=energy / duration, energy_J=energy,
                weight_N=weight, lift_over_weight=force_area / duration / weight)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("csv_file", type=Path)
    cli.add_argument("--mass-g", required=True, type=float, help="All-up mass including electronics")
    args = cli.parse_args()
    with args.csv_file.open(encoding="utf-8-sig", newline="") as stream:
        result = summarize(csv.DictReader(stream), args.mass_g)
    print("Input:", args.csv_file)
    for name, value in result.items():
        print(f"{name:>18}  {value:.5f}")
    print("A static ratio alone cannot establish flight capability.")
