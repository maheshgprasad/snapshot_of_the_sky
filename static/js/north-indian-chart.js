import { SIGN3 } from "./format.js"
import { planetGlyphs, bindBodies } from "./glyphs.js"
import { planetItems } from "./bhava-chalit.js"

// Houses stay fixed. House 1 is the top diamond; numbering runs anticlockwise.
export const NORTH_HOUSES = [
  {house: 1, points: [[200,0],[300,100],[200,200],[100,100]], sign: [200,36], box: [164,52,72,74]},
  {house: 2, points: [[0,0],[200,0],[100,100]], sign: [100,18], box: [64,26,72,26]},
  {house: 3, points: [[0,0],[100,100],[0,200]], sign: [22,72], box: [10,96,36,56]},
  {house: 4, points: [[0,200],[100,100],[200,200],[100,300]], sign: [46,200], box: [62,166,74,68]},
  {house: 5, points: [[0,200],[100,300],[0,400]], sign: [22,328], box: [10,248,36,56]},
  {house: 6, points: [[0,400],[200,400],[100,300]], sign: [100,382], box: [64,348,72,26]},
  {house: 7, points: [[200,400],[100,300],[200,200],[300,300]], sign: [200,364], box: [164,274,72,74]},
  {house: 8, points: [[200,400],[400,400],[300,300]], sign: [300,382], box: [264,348,72,26]},
  {house: 9, points: [[400,200],[300,300],[400,400]], sign: [378,328], box: [354,248,36,56]},
  {house: 10, points: [[400,200],[300,100],[200,200],[300,300]], sign: [354,200], box: [264,166,74,68]},
  {house: 11, points: [[400,0],[400,200],[300,100]], sign: [378,72], box: [354,96,36,56]},
  {house: 12, points: [[200,0],[400,0],[300,100]], sign: [300,18], box: [264,26,72,26]}
]

function path(points) {
  return `M${points.map(point => point.join(",")).join("L")}Z`
}

export function renderNorth(svg, model, onSelect) {
  svg.setAttribute("viewBox", "-4 -4 408 408")
  let html = `<rect x="-4" y="-4" width="408" height="408" fill="#0b1426"/>`
  for (const house of NORTH_HOUSES) {
    const sign = (model.ascSign + house.house - 1) % 12
    const lagna = house.house === 1
    const group = model.kind === "rashi"
      ? model.planets.filter(planet => planet.whole === house.house)
      : model.planets.filter(planet => planet.house === house.house)
    html += `<path d="${path(house.points)}" fill="#101c33" stroke="${lagna ? "#bd9b60" : "#31425c"}" stroke-width="${lagna ? 1.8 : 1}"/>`
    html += `<text x="${house.sign[0]}" y="${house.sign[1]}" fill="${lagna ? "#f6cf87" : "#a1b2ca"}" font-size="11">${SIGN3[sign]}${lagna ? " · Asc" : ""}</text>`
    html += planetGlyphs(planetItems(group, sign), house.box, {
      selected: model.selected, highlight: model.highlight, showSign: model.kind === "chalit", showDegree: model.kind === "chalit", fontBase: 10
    })
  }
  svg.innerHTML = html
  bindBodies(svg, onSelect)
}
