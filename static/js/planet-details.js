import { esc, houseShift } from "./format.js"

const $ = id => document.getElementById(id)

export function renderDetails({data, selected, degree, dms, signs, signIndex, onSelect}) {
  const planets = data.natal
  const planet = planets[selected]
  const sky = data.transit[selected]
  $("facts-kicker").textContent = "Natal planet"
  const changed = planet.whole !== planet.house
  const facts = [
    ["Planet", planet.name, false],
    ["Zodiac sign", signs[signIndex(planet.x)], false],
    ["Longitude", dms(planet.x), false],
    ["Rashi house", String(planet.whole), false],
    ["Bhava Chalit house", String(planet.house), changed],
    ["Nakshatra", planet.star[0], false],
    ["Pada", String(planet.star[1]), false],
    ["Star Lord", planet.star[2], false],
    ["Sub-Lord", planet.star[3], false],
    ["Motion", planet.retro ? "Retrograde" : "Direct", planet.retro],
    ["Transit sign", signs[signIndex(sky.x)], false],
    ["Transit longitude", dms(sky.x), false],
    ["Transit bhava", String(sky.house), sky.whole !== sky.house]
  ]
  $("facts").innerHTML = facts.map(([name, value, gold]) =>
    `<div><small>${esc(name)}</small><span class="value${gold ? " changed" : ""}">${esc(value)}</span></div>`).join("")
  $("planet-caption").textContent = "Birth positions in natal houses. Underlined values are a Bhava Chalit house that differs from the whole-sign house. ℞ indicates retrograde motion."
  const headings = ["Planet", "Position", "Nakshatra", "Pada", "Star lord", "Sub lord", "Rashi house", "Chalit house", "Movement"]
  $("grid").innerHTML = "<tr>" + headings.map(heading => `<th>${heading}</th>`).join("") + "</tr>" + planets.map((row, index) => {
    const move = houseShift(row.whole, row.house)
    const cells = [
      row.name + (row.retro ? " ℞" : ""),
      degree(row.x),
      ...row.star,
      row.whole,
      row.whole === row.house ? row.house : `<b>${row.house}</b>`,
      move === "Unchanged" ? move : `<b>${esc(move)}</b>`
    ]
    return `<tr class="pick${index === selected ? " selected" : ""}" data-index="${index}" tabindex="0" role="button">` +
      cells.map(value => `<td>${value}</td>`).join("") + "</tr>"
  }).join("")
  $("grid").querySelectorAll("tr.pick").forEach(row => {
    const index = Number(row.dataset.index)
    row.onclick = () => onSelect(index)
    row.onkeydown = event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        onSelect(index)
      }
    }
  })
  const cuspHeadings = ["House", "Position", "Nakshatra", "Pada", "Star lord", "Sub lord"]
  $("cusps").innerHTML = "<tr>" + cuspHeadings.map(heading => `<th>${heading}</th>`).join("") + "</tr>" + data.cusps.map(row =>
    "<tr>" + [row.name, degree(row.x), ...row.star].map(value => `<td>${value}</td>`).join("") + "</tr>").join("")
}
