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

1. Expand **Birth details**. Enter the local date and time, decimal coordinates, IANA time zone and ayanamsha. Apply the chart.
2. Change **Snapshot** to inspect an instant from birth onward. Switch to **Transits** to see that sky against natal houses. Select a marker to read its placement. Distances from the center separate labels and have no astronomical meaning.
3. Select a dasha card for its nine-period sequence. The highlighted row contains the snapshot instant. The full period can start before birth.
4. Compare whole-sign and Bhava Chalit placements or select **Natal cusps** for the twelve house starts and their lords.

## Calculation choices

- Swiss Ephemeris through [pysweph](https://pypi.org/project/pysweph/), built-in Moshier calculations, geocentric sidereal longitudes, Krishnamurti or Lahiri ayanamsha. Rahu is the mean ascending node. Ketu is opposite.
- [KP Placidus](https://jyotish.vip/kp-astrology/) uses the cusp as the start of each house. This is one Bhava Chalit convention. Polar locations can lack Placidus houses.
- [Vimshottari](https://samvat.in/learn/vimshottari-dasha/) uses 27 equal nakshatras and 365.25-day years. Elapsed fraction of the natal Moon's nakshatra determines elapsed Mahadasha. Children begin with the parent lord and receive their years divided by 120 as a fraction of the parent duration. Period ends are exclusive. KP sub-lords use the same proportions within each star.
- Both clocks use the birth zone. Dates span 1800–2200. Repeated daylight saving times use the first occurrence. Skipped times are rejected. Historical clock records, node, house, year and ayanamsha settings can change comparisons with other software.
- Astrology labels describe traditional calculations. No event prediction is provided.

## Tests

Run `python -m unittest -v` inside the virtual environment. The longitude fixture uses Astronomy Engine 2.1.19 at 2000-01-01 12:00 UTC with a 0.01° tolerance after ayanamsha adjustment. Other checks cover cusp indexing, node opposition, time conversion, dasha balance and boundary transitions.
# snapshot_of_the_sky
