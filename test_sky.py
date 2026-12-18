import unittest
import sky
from sky import YEAR, swe

Q = dict(birth="2000-01-01T12:00", target="2026-12-18T12:00",
         lat=13, lon=77, zone="UTC", mode="KP")


class SkyTests(unittest.TestCase):
    def test_longitudes(self):
        # Astronomy Engine, Ecliptic(GeoVector(body, J2000 UTC noon, true))
        expected = [280.36874, 223.32389, 271.88891, 241.56523,
                    327.96390, 25.25420, 40.39612]
        rows = sky.chart(Q)["natal"]
        offset = swe.get_ayanamsa_ut(2451545)
        for row, tropical in zip(rows, expected):
            self.assertAlmostEqual((row["x"]+offset)%360, tropical, delta=.01)
        self.assertAlmostEqual((rows[8]["x"]-rows[7]["x"])%360, 180)

    def test_houses(self):
        rows = sky.chart(Q)["cusps"]
        self.assertEqual([r["house"] for r in rows], list(range(1, 13)))
        asc = swe.houses_ex(2451545, 13, 77, b'P', swe.FLG_SIDEREAL)[1][0]
        self.assertAlmostEqual(rows[0]["x"], asc)

    def test_balance_and_boundaries(self):
        # Halfway through Ashwini, 3.5 of Ketu's 7 years remain.
        self.assertAlmostEqual(sky.periods(20/3, 0, 0)[0][0][2], 3.5*YEAR)
        periods = sky.periods(0, 0, 7*YEAR)
        for rows in periods:
            self.assertEqual([r[0] for r in rows if r[3]], ["Venus"])
        self.assertAlmostEqual(periods[1][0][2]/YEAR, 7+20*20/120)
        self.assertAlmostEqual(periods[2][0][2]/YEAR, 7+20*(20/120)**2)

    def test_time_zone(self):
        self.assertEqual(sky.chart(Q)["natal"], sky.chart(dict(
            Q, zone="Asia/Kolkata", birth="2000-01-01T17:30"))["natal"])
        with self.assertRaises(ValueError):
            sky.chart(dict(Q, target="1999-01-01T00:00"))
