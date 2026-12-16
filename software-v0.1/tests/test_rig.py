from rig import summarize
import unittest


def row(t, f):
    return dict(time_s=t, lift_N=f, volts_V=4, current_A=.5)


class Bench(unittest.TestCase):
    def test_irregular_sampling(self):
        r = summarize([row(0,0), row(1,2), row(3,2)],30)
        self.assertAlmostEqual(r["weight_N"],.2943)
        self.assertAlmostEqual(r["mean_lift_N"],5/3)
        self.assertAlmostEqual(r["energy_J"],6)

    def test_invalid(self):
        for rows in [[], [row(0,0)], [row(1,0),row(1,0)], [row(0,float("nan"))]]:
            with self.assertRaises(ValueError):
                summarize(rows,30)
