import { renderSouth } from "../static/js/south-indian-chart.js"
import { renderNorth } from "../static/js/north-indian-chart.js"

function svg() {
  return {
    attrs: {},
    innerHTML: "",
    setAttribute(name, value) { this.attrs[name] = value },
    querySelectorAll() { return [] }
  }
}

const planets = [
  {index: 0, name: "Sun", x: 12, house: 2, whole: 1, retro: false, star: ["Ashwini", 2, "Ketu", "Venus"]},
  {index: 1, name: "Moon", x: 18, house: 2, whole: 1, retro: false, star: ["Bharani", 1, "Venus", "Venus"]},
  {index: 6, name: "Saturn", x: 340, house: 12, whole: 12, retro: true, star: ["Revati", 4, "Mercury", "Mercury"]}
]
const base = {planets, asc: 10, ascSign: 0, selected: 6, highlight: true, transit: false, lines: ["Sky", "Bhava Chalit", "Aries Asc"]}

function cellText(html, sign) {
  const start = html.indexOf(`>${sign}`)
  if (start < 0) throw new Error("missing " + sign)
  let end = html.indexOf('width="99"', start)
  if (end < 0) end = html.indexOf('width="200"', start)
  if (end < 0) end = html.length
  return html.slice(start, end)
}

function visible(slice) {
  return [...slice.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(match => match[1].replace(/<[^>]+>/g, "")).join(" ")
}

const southRashi = svg()
renderSouth(southRashi, {...base, kind: "rashi"}, () => {})
const aries = cellText(southRashi.innerHTML, "Ari")
if (!aries.includes(">Su<") || !aries.includes(">Mo<")) throw new Error("Rashi companions did not share Aries")
if (cellText(southRashi.innerHTML, "Tau").includes(">Su<")) throw new Error("Sun leaked into Taurus on the Rashi chart")
const saturn = cellText(southRashi.innerHTML, "Pis")
if (!saturn.includes("Sa ℞")) throw new Error("Retrograde Saturn missing from Pisces")
if (southRashi.innerHTML.includes(">Su<") && aries.includes("Aqu")) throw new Error("unexpected")

const southChalit = svg()
renderSouth(southChalit, {...base, kind: "chalit"}, () => {})
const taurus = cellText(southChalit.innerHTML, "Tau")
if (!taurus.includes(">Su<") || !taurus.includes(">Mo<")) throw new Error("Chalit pair was not mapped from house 2 into Taurus")
if (cellText(southChalit.innerHTML, "Ari").includes(">Su<")) throw new Error("Chalit mapping changed the Aries compartment")
if (!taurus.includes(">Ari 12°00′</tspan>")) throw new Error("Actual rashi degree was not shown beside the Chalit planet")
if (!visible(taurus).includes("12°00′") || !visible(taurus).includes("18°00′")) throw new Error("Bhava Chalit degrees missing")
if (visible(aries).includes("12°00′")) throw new Error("Rashi chart should not repeat Bhava Chalit degrees")
if (!southChalit.innerHTML.includes('fill="#f6cf87"') || !southChalit.innerHTML.includes('fill="#95fff0"')) {
  throw new Error("House-change gold or selection teal missing")
}

const north = svg()
renderNorth(north, {...base, kind: "chalit"}, () => {})
if (north.attrs.viewBox !== "-4 -4 408 408") throw new Error("North Indian viewBox missing")
const house2 = north.innerHTML.split('d="M0,0L200,0L100,100Z')[1].split('d="M0,0L100,100L0,200Z')[0]
if (!visible(house2).includes("12°00′") || !visible(house2).includes("18°00′")) throw new Error("North Indian house 2 did not receive the Chalit planets")
if (!north.innerHTML.includes("Ari · Asc")) throw new Error("First house was not marked as the ascendant")

console.log("chart drawings ok")
