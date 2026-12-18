# Snapshot of the Sky

A local interactive sidereal chart and Vimshottari explorer. The initial chart uses fictional birth data in Bengaluru. No accounts, database, external scripts or remote chart requests.

## Run locally

Use Python 3.12. From the repository directory on Linux or macOS run

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sky.py
```

On Windows PowerShell run

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sky.py
```

Open [127.0.0.1:8081](http://127.0.0.1:8081). Keep the terminal open. Ctrl+C stops the server. Keep this single-user server on loopback. Swiss Ephemeris sidereal mode is process-wide.

1. Expand **Birth details**. Search for a city to fill latitude, longitude and time zone from GeoNames, or type the coordinates yourself. Enter the local date and time and ayanamsha, then apply the chart.
2. The main chart is the natal **Bhava Chalit**. **Skywheel** swaps into that same space when you want the circular sky. Change **Snapshot** to move the transit chart below, which places that moment’s planets in the natal bhavas. Degrees inside a Bhava Chalit compartment are the planet’s position in its own rashi. Select a planet in any chart to read it everywhere. On the skywheel, distances from the center separate labels and have no astronomical meaning.
3. Select a dasha card for its nine-period sequence. The highlighted row contains the snapshot instant. The full period can start before birth.
4. Compare the Rashi chart with the Bhava Chalit chart. **Highlight house changes** marks a planet when the Placidus bhava differs from the whole-sign house. On the dark page that mark is gold, and the selected planet is teal. Headings, panels, and the active dasha row use the same gold and teal. **Light** keeps the page and the charts in black and grey. **Dark** keeps the backdrop near black.
5. Under **Export PDF**, tick the charts and tables you want. The saved page is black on white, with each chart smaller and centered inside the page margins. A selected table includes every row, not only the rows that fit on screen. Vimshottari always includes the full Mahadasha, Antardasha, and Pratyantardasha sequences.

## Calculation choices

- Swiss Ephemeris through [pysweph](https://pypi.org/project/pysweph/), built-in Moshier calculations, geocentric sidereal longitudes, Krishnamurti or Lahiri ayanamsha. Rahu is the mean ascending node. Ketu is opposite.
- [KP Placidus](https://jyotish.vip/kp-astrology/) uses the cusp as the start of each house. This is one Bhava Chalit convention. Polar locations can lack Placidus houses.
- [Vimshottari](https://samvat.in/learn/vimshottari-dasha/) uses 27 equal nakshatras and 365.25-day years. Elapsed fraction of the natal Moon's nakshatra determines elapsed Mahadasha. Children begin with the parent lord and receive their years divided by 120 as a fraction of the parent duration. Period ends are exclusive. KP sub-lords use the same proportions within each star.
- Both clocks use the birth zone. Dates span 1800–2200. Repeated daylight saving times use the first occurrence. Skipped times are rejected. Historical clock records, node, house, year and ayanamsha settings can change comparisons with other software.
- Astrology labels describe traditional calculations. No event prediction is provided.
- City search uses the GeoNames `cities15000` list, with region and country names from the same dump, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates are the populated-place location rounded to four decimal places, and the time zone is the GeoNames IANA zone. See `data/ATTRIBUTION.txt`.

## Tests

Run `python -m unittest discover -v` inside the virtual environment. The longitude fixture uses Astronomy Engine 2.1.19 at 2000-01-01 12:00 UTC with a 0.01° tolerance after ayanamsha adjustment. Other checks cover cusp indexing, node opposition, time conversion, dasha balance, Bhava Chalit mapping, chart geometry and GeoNames lookup. `node tests/test_charts.mjs` checks the square drawings.
