import { SIGNS, SIGN3, ABBREV, dms, shortDegree, signIndex } from "./format.js"

export function indexedPlanets(planets) {
  return planets.map((planet, index) => ({...planet, index}))
}

export function chartCopy(kind, model, mode) {
  const asc = `${SIGNS[model.ascSign]} Asc ${dms(model.asc)} · ${mode}`
  if (kind === "rashi") {
    return {
      lines: ["Rashi", model.transit ? "Transit signs" : "Natal D1", asc],
      note: model.transit
        ? `${asc}. Transit longitudes in their sidereal signs.`
        : `${asc}. Planets sit in the sign of their sidereal longitude.`
    }
  }
  return {
    lines: [model.transit ? "Transit" : "Birth", "Bhava Chalit", asc],
    note: model.transit
      ? `${asc}. Transit planets are placed in natal Placidus houses, not in a separate transit horoscope.`
      : `${asc}. Each compartment is a bhava counted from the ascendant. The sign beside a planet is its actual rashi.`
  }
}

export function planetItems(planets, cellSign) {
  return planets.map(planet => ({
    index: planet.index,
    abbrev: ABBREV[planet.name],
    retro: planet.retro,
    changed: planet.whole !== planet.house,
    signAbbr: SIGN3[signIndex(planet.x)],
    degree: shortDegree(planet.x),
    aria: `${planet.name}${planet.retro ? ", retrograde" : ""}, ${SIGNS[signIndex(planet.x)]} ${shortDegree(planet.x)}`,
    title: `${planet.name} · ${SIGNS[signIndex(planet.x)]} ${shortDegree(planet.x)} · Rashi ${planet.whole} · Chalit ${planet.house}`
  }))
}
