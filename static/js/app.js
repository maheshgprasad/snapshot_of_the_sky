import { SIGNS, degree, dms, signIndex } from "./format.js"
import { renderWheel } from "./sky-wheel.js"
import { renderSouth } from "./south-indian-chart.js"
import { renderNorth } from "./north-indian-chart.js"
import { indexedPlanets, chartCopy } from "./bhava-chalit.js"
import { renderDasha } from "./dasha.js"
import { renderDetails } from "./planet-details.js"
import { bindPlaces } from "./places.js"
import { bindExport } from "./export-pdf.js"

const $ = id => document.getElementById(id)

function applyTheme(theme) {
  const next = theme === "light" ? "light" : "dark"
  document.documentElement.dataset.theme = next
  try { localStorage.setItem("snapshot-theme", next) } catch (error) {}
  $("theme-dark").classList.toggle("active", next === "dark")
  $("theme-light").classList.toggle("active", next === "light")
}
applyTheme(document.documentElement.dataset.theme || "dark")
$("theme-dark").onclick = () => applyTheme("dark")
$("theme-light").onclick = () => applyTheme("light")
const levels = ["Mahadasha", "Antardasha", "Pratyantardasha"]
let profile = Object.fromEntries(new FormData($("profile")))
let data, selected = 1, level = 2, seq = 0
let style = "south"
let shape = "chalit"
let highlight = true

function now() {
  const parts = new Intl.DateTimeFormat("sv-SE", {timeZone: profile.zone, dateStyle: "short", timeStyle: "medium"})
  $("target").value = parts.format(new Date()).replace(" ", "T")
}

function selectPlanet(index) {
  selected = index
  render({dasha: false})
}

function chartModel(kind, source) {
  return {
    kind,
    planets: indexedPlanets(data[source]),
    asc: data.cusps[0].x,
    ascSign: signIndex(data.cusps[0].x),
    selected,
    highlight,
    transit: source === "transit"
  }
}

function render(options = {}) {
  $("shape-wheel").classList.toggle("active", shape === "wheel")
  $("shape-chalit").classList.toggle("active", shape === "chalit")
  $("south").classList.toggle("active", style === "south")
  $("north").classList.toggle("active", style === "north")
  $("changes").checked = highlight
  $("wheel").classList.toggle("is-off", shape !== "wheel")
  $("sky-square").classList.toggle("is-off", shape !== "chalit")
  $("sky-title").textContent = shape === "wheel" ? "Skywheel" : "Bhava Chalit"
  $("sky-note").textContent = shape === "wheel"
    ? "The circular sky is here to explore. Dots mark exact positions. Spokes show natal house boundaries, starting with the Ascendant at left."
    : "Natal Placidus bhavas on the " + (style === "south" ? "South Indian" : "North Indian") + " layout. Degrees are the planet’s position inside its own rashi."
  const draw = style === "south" ? renderSouth : renderNorth
  const natal = chartModel("chalit", "natal")
  natal.lines = chartCopy("chalit", natal, profile.mode).lines
  draw($("sky-square"), natal, selectPlanet)
  renderWheel($("wheel"), $("readout"), {data, view: "natal", selected, signs: SIGNS, degree, onSelect: selectPlanet})
  if (shape === "chalit") {
    const planet = data.natal[selected]
    $("readout").textContent = [planet.name, degree(planet.x), "Bhava " + planet.house, planet.retro ? "Retrograde" : "Direct"].join(" · ")
  }
  if (options.dasha !== false) renderDasha({data, level, zone: profile.zone, levels, onLevel: setLevel})
  const rashi = chartModel("rashi", "natal")
  const rashiCopy = chartCopy("rashi", rashi, profile.mode)
  rashi.lines = rashiCopy.lines
  $("rashi-note").textContent = rashiCopy.note
  draw($("rashi"), rashi, selectPlanet)
  const transit = chartModel("chalit", "transit")
  const transitCopy = chartCopy("chalit", transit, profile.mode)
  transit.lines = transitCopy.lines
  $("transit-note").textContent = transitCopy.note
  draw($("transit-chart"), transit, selectPlanet)
  renderDetails({data, selected, degree, dms, signs: SIGNS, signIndex, onSelect: selectPlanet})
}

function setLevel(next) {
  level = next
  renderDasha({data, level, zone: profile.zone, levels, onLevel: setLevel})
}

async function refresh() {
  const id = ++seq
  $("output").hidden = true
  $("asc").textContent = ""
  $("error").textContent = ""
  try {
    const response = await fetch("/chart", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({...profile, target: $("target").value})
    })
    const result = await response.json()
    if (id !== seq) return
    if (result.error) throw Error(result.error)
    data = result
    $("summary").textContent = "Birth details  ·  " + profile.birth.replace("T", " ") + "  ·  " + profile.zone + "  ·  " + profile.mode + "  /  Edit"
    $("asc").textContent = "Ascendant  ·  " + degree(data.cusps[0].x)
    render()
    $("output").hidden = false
  } catch (error) {
    if (id === seq) $("error").textContent = error.message
  }
}

$("profile").onsubmit = event => {
  event.preventDefault()
  profile = Object.fromEntries(new FormData(event.target))
  if ($("target").value < profile.birth) $("target").value = profile.birth
  $("settings").open = false
  refresh()
}
$("now").onclick = () => { try { now(); refresh() } catch (error) { $("error").textContent = error.message } }
$("target").onchange = refresh
$("shape-wheel").onclick = () => { shape = "wheel"; render({dasha: false}) }
$("shape-chalit").onclick = () => { shape = "chalit"; render({dasha: false}) }
$("south").onclick = () => { style = "south"; render({dasha: false}) }
$("north").onclick = () => { style = "north"; render({dasha: false}) }
$("changes").onchange = () => { highlight = $("changes").checked; render({dasha: false}) }

bindPlaces()
bindExport()
now()
refresh()
