import { SIGN3, esc, signIndex, chalitDisplayIndex } from "./format.js"
import { planetGlyphs, bindBodies } from "./glyphs.js"
import { planetItems } from "./bhava-chalit.js"

// Fixed signs, clockwise from Pisces at the top left. Null is the centre.
export const SOUTH_GRID = [
  [11, 0, 1, 2],
  [10, null, null, 3],
  [9, null, null, 4],
  [8, 7, 6, 5]
]

export function renderSouth(svg, model, onSelect) {
  const cell = 100
  svg.setAttribute("viewBox", "0 0 400 400")
  let html = `<rect class="sheet" width="400" height="400" rx="8"/>`
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const sign = SOUTH_GRID[row][col]
      if (sign == null) continue
      const x = col * cell
      const y = row * cell
      const house = (sign - model.ascSign + 12) % 12 + 1
      const asc = sign === model.ascSign
      const group = model.kind === "rashi"
        ? model.planets.filter(planet => signIndex(planet.x) === sign)
        : model.planets.filter(planet => chalitDisplayIndex(model.asc, planet.house) === sign)
      html += `<rect class="cell${asc ? " asc" : ""}" x="${x + 0.5}" y="${y + 0.5}" width="99" height="99"/>`
      html += `<text class="sign${asc ? " asc" : ""}" x="${x + 8}" y="${y + 16}" font-size="12" style="text-anchor:start">${SIGN3[sign]}${asc ? " · Asc" : ""}</text>`
      html += `<text class="house" x="${x + 92}" y="${y + 16}" font-size="10" style="text-anchor:end">${model.kind === "chalit" ? "B" : "H"}${house}</text>`
      html += planetGlyphs(planetItems(group, sign), [x + 6, y + 28, 88, 66], {
        selected: model.selected, highlight: model.highlight, showSign: model.kind === "chalit", showDegree: model.kind === "chalit", fontBase: 12
      })
    }
  }
  html += `<rect class="centre" x="100" y="100" width="200" height="200"/>`
  model.lines.forEach((line, index) => {
    const title = index === 0
    html += `<text class="center${title ? " title" : ""}" x="200" y="${158 + index * 28}" font-size="${title ? 20 : 12}" font-family="${title ? "Georgia, serif" : "system-ui"}">${esc(line)}</text>`
  })
  svg.innerHTML = html
  bindBodies(svg, onSelect)
}
