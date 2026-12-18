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
  let html = `<rect width="400" height="400" fill="#0b1426" rx="8"/>`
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
      html += `<rect x="${x + 0.5}" y="${y + 0.5}" width="99" height="99" fill="#101c33" stroke="${asc ? "#bd9b60" : "#31425c"}" stroke-width="${asc ? 1.8 : 1}"/>`
      html += `<text x="${x + 8}" y="${y + 16}" fill="${asc ? "#f6cf87" : "#a1b2ca"}" font-size="12" style="text-anchor:start">${SIGN3[sign]}${asc ? " · Asc" : ""}</text>`
      html += `<text x="${x + 92}" y="${y + 16}" fill="#7f93ad" font-size="10" style="text-anchor:end">${model.kind === "chalit" ? "B" : "H"}${house}</text>`
      html += planetGlyphs(planetItems(group, sign), [x + 6, y + 28, 88, 66], {
        selected: model.selected, highlight: model.highlight, showSign: model.kind === "chalit", showDegree: model.kind === "chalit", fontBase: 12
      })
    }
  }
  html += `<rect x="100" y="100" width="200" height="200" fill="#0e192c"/>`
  model.lines.forEach((line, index) => {
    const title = index === 0
    html += `<text x="200" y="${158 + index * 28}" fill="${title ? "#f6cf87" : "#becde2"}" font-size="${title ? 20 : 12}" font-family="${title ? "Georgia, serif" : "system-ui"}">${esc(line)}</text>`
  })
  svg.innerHTML = html
  bindBodies(svg, onSelect)
}
