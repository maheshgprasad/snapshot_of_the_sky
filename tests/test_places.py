import json
import threading
import unittest
from http.client import HTTPConnection
from http.server import HTTPServer

import sky


class PlaceTests(unittest.TestCase):
    def test_bengaluru_and_aliases(self):
        rows = sky.search_places("Bengaluru")
        self.assertEqual(rows[0]["label"], "Bengaluru, Karnataka, India")
        self.assertAlmostEqual(rows[0]["lat"], 12.9719, delta=0.01)
        self.assertAlmostEqual(rows[0]["lon"], 77.5937, delta=0.01)
        self.assertEqual(rows[0]["zone"], "Asia/Kolkata")
        alias = sky.search_places("Bangalore")
        self.assertEqual(alias[0]["zone"], "Asia/Kolkata")
        self.assertAlmostEqual(alias[0]["lat"], 12.97, delta=0.05)

    def test_ranking_and_short_queries(self):
        paris = sky.search_places("Paris")
        self.assertTrue(paris[0]["label"].startswith("Paris, Ile-de-France"))
        self.assertEqual(paris[0]["zone"], "Europe/Paris")
        york = [row["label"] for row in sky.search_places("New York")]
        self.assertTrue(york[0].startswith("New York City"))
        self.assertNotIn("Jakarta, Indonesia", york[:3])
        self.assertEqual(sky.search_places("b"), [])
        self.assertEqual(sky.search_places("zzzznotaplace"), [])

    def test_static_paths(self):
        self.assertIsNotNone(sky.resolve_static("/static/js/app.js"))
        self.assertIsNone(sky.resolve_static("/static/../sky.py"))
        self.assertIsNone(sky.resolve_static("/static/%2e%2e/sky.py"))
        self.assertIsNone(sky.resolve_static("/sky.py"))


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = HTTPServer(("127.0.0.1", 0), sky.Handler)
        cls.port = cls.httpd.server_address[1]
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.thread.join(timeout=2)

    def get(self, path):
        connection = HTTPConnection("127.0.0.1", self.port, timeout=5)
        connection.request("GET", path)
        response = connection.getresponse()
        body = response.read()
        connection.close()
        return response.status, response.getheader("Content-Type"), body

    def test_pages_places_and_chart(self):
        status, content, body = self.get("/")
        self.assertEqual(status, 200)
        self.assertIn("text/html", content)
        self.assertIn(b"Bhava Chalit", body)
        self.assertIn(b"Skywheel", body)
        self.assertIn(b"transit-chart", body)
        self.assertIn(b"Export PDF", body)
        self.assertIn(b"theme-light", body)
        self.assertIn(b'id="dasha-print"', body)
        self.assertIn(b'data-export="cusps"', body)
        status, content, css = self.get("/static/css/styles.css")
        self.assertEqual(status, 200)
        self.assertIn(b"overflow:visible", css)
        self.assertIn(b"@page{margin:16mm}", css)
        self.assertIn(b"max-width:150mm", css)
        self.assertIn(b"margin:8px auto 12px", css)
        self.assertIn(b"--bg:#0a0a0a", css)
        self.assertIn(b"--bg:#f3f3f1", css)
        self.assertIn(b"--gold:#f6cf87", css)
        self.assertIn(b"--teal:#95fff0", css)
        self.assertIn(b"--panel:#101a2c", css)
        self.assertIn(b"--heading:#f6cf87", css)
        self.assertIn(b'id="wheel"', body)
        status, content, body = self.get("/static/js/sky-wheel.js")
        self.assertEqual(status, 200)
        self.assertIn("javascript", content)
        status, _, body = self.get("/static/%2e%2e/sky.py")
        self.assertEqual(status, 404)
        status, content, body = self.get("/places?q=Bengaluru")
        self.assertEqual(status, 200)
        payload = json.loads(body)
        self.assertEqual(payload["places"][0]["zone"], "Asia/Kolkata")
        connection = HTTPConnection("127.0.0.1", self.port, timeout=5)
        raw = json.dumps(dict(birth="2000-01-01T12:00", target="2026-12-18T12:00",
                              lat=13, lon=77, zone="UTC", mode="KP"))
        connection.request("POST", "/chart", body=raw, headers={"Content-Type": "application/json"})
        response = connection.getresponse()
        chart = json.loads(response.read())
        connection.close()
        self.assertEqual(response.status, 200)
        self.assertEqual(len(chart["natal"]), 9)
        self.assertEqual(len(chart["cusps"]), 12)
