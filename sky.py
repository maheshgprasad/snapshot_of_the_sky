"""Local, single-threaded chart server. Swiss Ephemeris sidereal mode is global."""
from datetime import datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, unquote, urlparse
from collections import defaultdict
import json
import unicodedata
import swisseph as swe

LORDS = "Ketu Venus Sun Moon Mars Rahu Jupiter Saturn Mercury".split()
YEARS = [7, 20, 6, 10, 7, 18, 16, 19, 17]
YEAR = 365.25 * 86400
STARS = ("Ashwini|Bharani|Krittika|Rohini|Mrigashira|Ardra|Punarvasu|Pushya|Ashlesha|"
         "Magha|Purva Phalguni|Uttara Phalguni|Hasta|Chitra|Swati|Vishakha|Anuradha|"
         "Jyeshtha|Mula|Purva Ashadha|Uttara Ashadha|Shravana|Dhanishta|Shatabhisha|"
         "Purva Bhadrapada|Uttara Bhadrapada|Revati").split("|")
SIGNS = ("Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius "
         "Capricorn Aquarius Pisces").split()
ABBREV = {"Sun": "Su", "Moon": "Mo", "Mercury": "Me", "Venus": "Ve", "Mars": "Ma",
          "Jupiter": "Ju", "Saturn": "Sa", "Rahu": "Ra", "Ketu": "Ke"}
ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
DATA = ROOT / "data"
MIME = {".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
        ".svg": "image/svg+xml", ".html": "text/html; charset=utf-8"}
_CATALOG = None


def divide(first, start, span):
    elapsed = 0
    for offset in range(9):
        i = (first + offset) % 9
        left = start + span * elapsed / 120
        elapsed += YEARS[i]
        yield i, left, start + span * elapsed / 120


def star_info(x):
    index, fraction = divmod(x * 3 / 40, 1)
    i = int(index) % 9
    sub = next(j for j, _, end in divide(i, 0, 1) if fraction < end)
    return [STARS[int(index)], int(fraction * 4) + 1, LORDS[i], LORDS[sub]]


def periods(moon, birth, target):
    index, fraction = divmod(moon * 3 / 40, 1)
    first = int(index) % 9
    start = birth - fraction * YEARS[first] * YEAR
    start += ((target - start) // (120 * YEAR)) * 120 * YEAR
    span = 120 * YEAR
    result = []
    for _ in range(3):
        rows = list(divide(first, start, span))
        result.append([[LORDS[i], a, b, a <= target < b] for i, a, b in rows])
        first, start, end = next(row for row in rows if target < row[2])
        span = end - start
    return result


def local_time(value, zone):
    dt = datetime.fromisoformat(value)
    if dt.tzinfo or not 1800 <= dt.year <= 2200:
        raise ValueError("Use local dates between 1800 and 2200.")
    stamp = dt.replace(tzinfo=zone).timestamp()
    if datetime.fromtimestamp(stamp, zone).replace(tzinfo=None) != dt:
        raise ValueError("This clock time does not exist in the selected zone.")
    return stamp


def sign_index(longitude):
    return int(longitude % 360 // 30)


def placidus_house(longitude, cusps):
    return min(range(12), key=lambda k: (longitude - cusps[k]) % 360) + 1


def chalit_display_index(ascendant_longitude, house):
    house = int(house)
    if not 1 <= house <= 12:
        raise ValueError("House must be between 1 and 12.")
    return (sign_index(ascendant_longitude) + house - 1) % 12


def house_shift(rashi_house, chalit_house):
    delta = (int(chalit_house) - int(rashi_house)) % 12
    if delta == 0:
        return "Unchanged"
    if delta == 1:
        return "Next house"
    if delta == 11:
        return "Previous house"
    if delta <= 6:
        return f"{delta} houses ahead"
    return f"{12 - delta} houses back"


def planet_abbrev(planet):
    mark = ABBREV[planet["name"]]
    return mark + " ℞" if planet["retro"] else mark


def rashi_groups(planets):
    groups = [[] for _ in range(12)]
    for planet in planets:
        groups[sign_index(planet["x"])].append(planet)
    return groups


def chalit_groups(planets, ascendant_longitude):
    groups = [[] for _ in range(12)]
    for planet in planets:
        groups[chalit_display_index(ascendant_longitude, planet["house"])].append(planet)
    return groups


def chart(q):
    zone = ZoneInfo(q["zone"].strip())
    birth, target = [local_time(q[k], zone) for k in ("birth", "target")]
    if target < birth:
        raise ValueError("Choose a snapshot at or after birth.")
    lat, lon = float(q["lat"]), float(q["lon"])
    if not (-90 < lat < 90 and -180 <= lon <= 180):
        raise ValueError("Check latitude and longitude.")
    swe.set_sid_mode({"KP": swe.SIDM_KRISHNAMURTI, "Lahiri": swe.SIDM_LAHIRI}[q["mode"]])
    jd = birth / 86400 + 2440587.5
    cusps = swe.houses_ex(jd, lat, lon, b'P', swe.FLG_SIDEREAL)[0][1:]
    flags = swe.FLG_MOSEPH | swe.FLG_SPEED | swe.FLG_SIDEREAL

    def position(name, x, speed):
        return dict(name=name, x=x, retro=speed < 0, house=placidus_house(x, cusps),
                    whole=(int(x//30)-int(cusps[0]//30)) % 12 + 1, star=star_info(x))

    def planets(day):
        rows = []
        for i, name in enumerate("Sun Moon Mercury Venus Mars Jupiter Saturn Rahu".split()):
            data, _, _ = swe.calc_ut(day, i if i < 7 else swe.MEAN_NODE, flags)
            rows.append(position(name, data[0], data[3]))
        rows.append(position("Ketu", (data[0]+180) % 360, data[3]))
        return rows

    natal = planets(jd)
    return dict(natal=natal, transit=planets(target/86400 + 2440587.5),
                cusps=[position(str(i+1), x, 0) for i, x in enumerate(cusps)],
                periods=periods(natal[1]["x"], birth, target))


def _fold(text):
    text = unicodedata.normalize("NFKD", text)
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    cleaned = []
    for ch in text.casefold():
        cleaned.append(ch if ch.isascii() and ch.isalnum() else " ")
    return " ".join("".join(cleaned).split())


def _catalog():
    global _CATALOG
    if _CATALOG is not None:
        return _CATALOG
    countries = {}
    for line in (DATA / "countryInfo.txt").read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        cols = line.split("\t")
        if len(cols) > 4:
            countries[cols[0]] = cols[4]
    regions = {}
    for line in (DATA / "admin1CodesASCII.txt").read_text(encoding="utf-8").splitlines():
        cols = line.split("\t")
        if len(cols) > 2:
            regions[cols[0]] = cols[2] or cols[1]
    places = []
    buckets = defaultdict(list)
    with (DATA / "cities15000.txt").open(encoding="utf-8") as handle:
        for line in handle:
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 18:
                continue
            try:
                lat, lon = round(float(cols[4]), 4), round(float(cols[5]), 4)
                population = int(cols[14] or 0)
            except ValueError:
                continue
            country = countries.get(cols[8], cols[8])
            region = regions.get(f"{cols[8]}.{cols[10]}", "")
            city = cols[1]
            parts = [city]
            if region and _fold(region) != _fold(city):
                parts.append(region)
            if country and _fold(country) != _fold(city):
                parts.append(country)
            keys = []
            seen = set()
            for raw in (cols[1], cols[2], *cols[3].split(",")):
                key = _fold(raw)
                if 2 <= len(key) <= 48 and len(key.split()) <= 6 and key not in seen:
                    seen.add(key)
                    keys.append(key)
            if not keys or not cols[17]:
                continue
            idx = len(places)
            prefixes = set()
            for key in keys:
                for word in key.split():
                    if len(word) >= 2:
                        prefixes.add(word[:2])
            for prefix in prefixes:
                buckets[prefix].append(idx)
            places.append((", ".join(parts), lat, lon, cols[17], population, tuple(keys)))
    _CATALOG = (places, buckets)
    return _CATALOG


def _score(keys, words, folded):
    best = None
    for key in keys:
        key_words = key.split()
        # Ignore long descriptive aliases so "New York" does not surface
        # every historical nickname that merely contains those words.
        if len(key_words) > len(words) + 1:
            continue
        if folded == key:
            rank = 1000
        elif key.startswith(folded):
            rank = 700
        elif all(any(part.startswith(word) for part in key_words) for word in words):
            rank = 500
        elif folded in key:
            rank = 300
        else:
            continue
        rank += max(0, 40 - len(key))
        if best is None or rank > best:
            best = rank
    return best


def search_places(query, limit=8):
    folded = _fold(query if isinstance(query, str) else "")
    if not 2 <= len(folded) <= 80:
        return []
    words = [word for word in folded.split() if len(word) >= 2]
    if not words:
        return []
    places, buckets = _catalog()
    seen = set()
    for word in words:
        for idx in buckets.get(word[:2], ()):
            seen.add(idx)
    ranked = []
    for idx in seen:
        place = places[idx]
        rank = _score(place[5], words, folded)
        if rank is None:
            continue
        ranked.append((rank + min(place[4], 8_000_000) / 80_000, place[4], idx))
    ranked.sort(key=lambda item: (-item[0], -item[1], places[item[2]][0]))
    return [{"label": places[idx][0], "lat": places[idx][1], "lon": places[idx][2],
             "zone": places[idx][3]} for _, _, idx in ranked[:limit]]


def resolve_static(url_path):
    if not isinstance(url_path, str) or not url_path.startswith("/static/"):
        return None
    rel = unquote(url_path[len("/static/"):])
    if not rel or rel.endswith("/") or "\\" in rel or rel.startswith("/"):
        return None
    if any(part in ("", ".", "..") for part in rel.split("/")):
        return None
    candidate = (STATIC / rel).resolve()
    try:
        candidate.relative_to(STATIC)
    except ValueError:
        return None
    return candidate if candidate.is_file() else None


class Handler(BaseHTTPRequestHandler):
    def _send(self, status, content_type, body, cache="no-store"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", cache)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/":
            return self._send(200, "text/html; charset=utf-8", (ROOT / "index.html").read_bytes())
        if parsed.path == "/places":
            query = parse_qs(parsed.query).get("q", [""])[0]
            try:
                body = json.dumps({"places": search_places(query)}).encode()
            except OSError:
                body = json.dumps({"error": "The GeoNames place list is unavailable."}).encode()
                return self._send(500, "application/json", body)
            return self._send(200, "application/json", body)
        target = resolve_static(parsed.path)
        if target is None:
            return self.send_error(404)
        return self._send(200, MIME.get(target.suffix, "application/octet-stream"),
                          target.read_bytes(), cache="no-cache")

    def do_POST(self):
        if self.path != "/chart" or self.headers.get("Content-Type") != "application/json":
            return self.send_error(400)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= 4096:
                raise ValueError("Invalid input size.")
            result = chart(json.loads(self.rfile.read(size)))
        except ZoneInfoNotFoundError:
            result = {"error": "Enter an IANA time zone such as Asia/Kolkata."}
        except swe.Error:
            result = {"error": "Placidus houses unavailable for this latitude and time."}
        except (KeyError, ValueError, TypeError, AttributeError) as exc:
            result = {"error": str(exc)}
        self.send_response(400 if "error" in result else 200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())


if __name__ == "__main__":
    print("Open http://127.0.0.1:8081")
    HTTPServer(("127.0.0.1", 8081), Handler).serve_forever()
