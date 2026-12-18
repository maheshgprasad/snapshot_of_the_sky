import json
import re
import unittest
from pathlib import Path

import sky

ROOT = Path(__file__).resolve().parents[1]
Q = dict(birth="2000-01-01T12:00", target="2026-12-18T12:00",
         lat=13, lon=77, zone="UTC", mode="KP")


def _inside(poly, x, y):
    count = False
    for i, (x1, y1) in enumerate(poly):
        x2, y2 = poly[(i + 1) % len(poly)]
        if (y1 > y) != (y2 > y):
            cross = (x2 - x1) * (y - y1) / (y2 - y1) + x1
            if x < cross:
                count = not count
    return count


class MappingTests(unittest.TestCase):
    def test_sign_boundaries(self):
        self.assertEqual(sky.sign_index(0), 0)
        self.assertEqual(sky.sign_index(360), 0)
        self.assertEqual(sky.sign_index(359.999), 11)
        self.assertEqual(sky.sign_index(30), 1)
        self.assertEqual(sky.sign_index(-0.1), 11)
        for sign in range(12):
            self.assertEqual(sky.sign_index(sign * 30), sign)
            self.assertEqual(sky.sign_index(sign * 30 + 29.999), sign)

    def test_twelve_ascendants(self):
        for asc_sign in range(12):
            asc = asc_sign * 30 + 0.25
            self.assertEqual(sky.sign_index(asc), asc_sign)
            for house in range(1, 13):
                self.assertEqual(sky.chalit_display_index(asc, house), (asc_sign + house - 1) % 12)
            self.assertEqual(sky.chalit_display_index(asc, 1), asc_sign)

    def test_cusp_boundaries(self):
        cusps = [10, 40, 70, 100, 130, 160, 190, 220, 250, 280, 310, 340]
        self.assertEqual(sky.placidus_house(10, cusps), 1)
        self.assertEqual(sky.placidus_house(9.999, cusps), 12)
        self.assertEqual(sky.placidus_house(39.999, cusps), 1)
        self.assertEqual(sky.placidus_house(40, cusps), 2)
        self.assertEqual(sky.placidus_house(339.999, cusps), 11)
        self.assertEqual(sky.placidus_house(340, cusps), 12)

    def test_house_shift_examples(self):
        self.assertEqual(sky.house_shift(3, 3), "Unchanged")
        self.assertEqual(sky.house_shift(5, 4), "Previous house")
        self.assertEqual(sky.house_shift(7, 8), "Next house")
        self.assertEqual(sky.house_shift(6, 6), "Unchanged")
        self.assertEqual(sky.house_shift(5, 7), "2 houses ahead")
        self.assertEqual(sky.house_shift(5, 3), "2 houses back")

    def test_same_house_empty_house_and_retrograde(self):
        planets = [
            {"name": "Sun", "x": 10, "house": 1, "whole": 1, "retro": False, "star": ["Ashwini", 2, "Ketu", "Venus"]},
            {"name": "Moon", "x": 20, "house": 1, "whole": 1, "retro": True, "star": ["Bharani", 1, "Venus", "Venus"]},
            {"name": "Saturn", "x": 350, "house": 12, "whole": 12, "retro": True, "star": ["Revati", 4, "Mercury", "Mercury"]},
        ]
        groups = sky.rashi_groups(planets)
        self.assertEqual([p["name"] for p in groups[0]], ["Sun", "Moon"])
        self.assertEqual(groups[1], [])
        self.assertEqual(len([g for g in groups if not g]), 10)
        chalit = sky.chalit_groups(planets, 15)
        self.assertEqual([p["name"] for p in chalit[0]], ["Sun", "Moon"])
        self.assertEqual(planets[0]["x"], 10)
        self.assertEqual(planets[0]["star"][0], "Ashwini")
        self.assertEqual(sky.planet_abbrev(planets[1]), "Mo ℞")
        self.assertEqual(sky.planet_abbrev(planets[0]), "Su")
        self.assertIn("℞", sky.planet_abbrev({"name": "Saturn", "retro": True}))

    def test_rahu_ketu_and_longitude_preserved(self):
        chart = sky.chart(Q)
        natal = chart["natal"]
        rahu, ketu = natal[7], natal[8]
        self.assertAlmostEqual((ketu["x"] - rahu["x"]) % 360, 180)
        self.assertEqual((sky.sign_index(ketu["x"]) - sky.sign_index(rahu["x"])) % 12, 6)
        before = [(p["name"], p["x"], tuple(p["star"]), p["whole"]) for p in natal]
        asc = chart["cusps"][0]["x"]
        for planet in natal:
            sky.chalit_display_index(asc, planet["house"])
            sky.sign_index(planet["x"])
            self.assertEqual(sky.sign_index(planet["x"]), int(planet["x"] // 30))
            cell = sky.chalit_display_index(asc, planet["house"])
            self.assertEqual(cell != sky.sign_index(planet["x"]), planet["whole"] != planet["house"])
        self.assertEqual(before, [(p["name"], p["x"], tuple(p["star"]), p["whole"]) for p in natal])

    def test_kp_lahiri_and_snapshot_date(self):
        kp = sky.chart(Q)
        lahiri = sky.chart(dict(Q, mode="Lahiri"))
        later = sky.chart(dict(Q, target="2010-06-01T00:00"))
        self.assertNotEqual([p["x"] for p in kp["natal"]], [p["x"] for p in lahiri["natal"]])
        self.assertEqual(kp["natal"], later["natal"])
        self.assertNotEqual(kp["transit"][0]["x"], later["transit"][0]["x"])
        self.assertNotEqual(kp["periods"], later["periods"])
        for chart in (kp, lahiri, later):
            asc = chart["cusps"][0]["x"]
            for key in ("natal", "transit"):
                for planet in chart[key]:
                    self.assertEqual(planet["x"], planet["x"])
                    self.assertEqual(
                        sky.chalit_display_index(asc, planet["house"]),
                        (sky.sign_index(asc) + planet["house"] - 1) % 12)

    def test_degree_stays_with_rashi_when_bhava_differs(self):
        chart = sky.chart(dict(Q, lat=12.9716, lon=77.5946, zone="Asia/Kolkata"))
        asc = chart["cusps"][0]["x"]
        sun, transit_sun = chart["natal"][0], chart["transit"][0]
        self.assertNotEqual(round(sun["x"], 2), round(transit_sun["x"], 2))
        self.assertEqual(sky.sign_index(sun["x"]), sky.SIGNS.index("Sagittarius"))
        self.assertEqual(sky.chalit_display_index(asc, sun["house"]), sky.sign_index(sun["x"]))
        mercury = chart["natal"][2]
        self.assertEqual(sky.sign_index(mercury["x"]), sky.SIGNS.index("Sagittarius"))
        self.assertNotEqual(sky.chalit_display_index(asc, mercury["house"]), sky.sign_index(mercury["x"]))
        script = (ROOT / "static/js/glyphs.js").read_text()
        self.assertIn("item.signAbbr", script)
        self.assertIn("item.degree", script)
        self.assertIn('model.transit ? "Transit" : "Birth"', (ROOT / "static/js/bhava-chalit.js").read_text())

    def test_client_formulas_and_chart_geometry(self):
        script = (ROOT / "static/js/format.js").read_text()
        signs = re.search(r"export const SIGNS = (\[.*?\])", script, re.S).group(1)
        self.assertEqual(json.loads(signs), sky.SIGNS)
        self.assertIn("((longitude % 360) + 360) % 360", script)
        self.assertIn("(signIndex(ascendant) + house - 1) % 12", script)
        south = (ROOT / "static/js/south-indian-chart.js").read_text()
        grid = json.loads(re.search(r"export const SOUTH_GRID = (\[[\s\S]*?\n\])", south).group(1))
        self.assertEqual(grid[0], [11, 0, 1, 2])
        self.assertEqual(grid[1][3], 3)
        self.assertEqual(grid[3], [8, 7, 6, 5])
        self.assertEqual(grid[2][0], 9)
        north = (ROOT / "static/js/north-indian-chart.js").read_text()
        houses = re.findall(
            r"\{house:\s*(\d+),\s*points:\s*(\[\[.*?\]\]),\s*sign:\s*(\[[^\]]+\]),\s*box:\s*(\[[^\]]+\])\}",
            north)
        self.assertEqual([int(house) for house, *_ in houses], list(range(1, 13)))
        parsed = []
        for house, points, sign, box in houses:
            parsed.append((int(house), json.loads(points), json.loads(sign), json.loads(box)))
        by_house = {house: (points, sign, box) for house, points, sign, box in parsed}
        def centroid(points):
            return (sum(p[0] for p in points) / len(points), sum(p[1] for p in points) / len(points))
        self.assertLess(centroid(by_house[2][0])[0], centroid(by_house[1][0])[0])
        self.assertGreater(centroid(by_house[12][0])[0], centroid(by_house[1][0])[0])
        self.assertGreater(centroid(by_house[7][0])[1], centroid(by_house[1][0])[1])
        self.assertLess(centroid(by_house[4][0])[0], 200)
        self.assertGreater(centroid(by_house[10][0])[0], 200)
        for house, points, sign, box in parsed:
            self.assertTrue(_inside(points, *sign))
            x, y, w, h = box
            for px in (x + 1, x + w / 2, x + w - 1):
                for py in (y + 1, y + h / 2, y + h - 1):
                    self.assertTrue(_inside(points, px, py), (house, px, py))
        app = (ROOT / "static/js/app.js").read_text()
        self.assertIn('shape = "chalit"', app)
        self.assertIn("shape-chalit", app)
        self.assertIn('chartModel("chalit", "natal")', app)
        self.assertIn('chartModel("chalit", "transit")', app)
