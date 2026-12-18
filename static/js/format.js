export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
export const SIGN3 = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"]
export const ABBREV = {Sun: "Su", Moon: "Mo", Mercury: "Me", Venus: "Ve", Mars: "Ma", Jupiter: "Ju", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke"}

const pad = n => String(n).padStart(2, "0")

export function esc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch])
}

export function signIndex(longitude) {
  const x = ((longitude % 360) + 360) % 360
  return Math.floor(x / 30)
}

export function chalitDisplayIndex(ascendant, house) {
  return (signIndex(ascendant) + house - 1) % 12
}

export function houseShift(rashiHouse, chalitHouse) {
  const delta = (chalitHouse - rashiHouse + 120) % 12
  if (delta === 0) return "Unchanged"
  if (delta === 1) return "Next house"
  if (delta === 11) return "Previous house"
  if (delta <= 6) return `${delta} houses ahead`
  return `${12 - delta} houses back`
}

export function abbrev(planet) {
  return ABBREV[planet.name] + (planet.retro ? " ℞" : "")
}

export function dms(x) {
  const seconds = Math.floor(x * 3600) % 108000
  return Math.floor(seconds / 3600) + "°" + pad(Math.floor(seconds / 60) % 60) + "′" + pad(seconds % 60) + "″"
}

export function shortDegree(x) {
  const seconds = Math.floor(((x % 360) + 360) % 360 * 3600) % 108000
  return Math.floor(seconds / 3600) + "°" + pad(Math.floor(seconds / 60) % 60) + "′"
}

export function degree(x) {
  const seconds = Math.floor(x * 3600) % 108000
  return SIGNS[Math.floor(x / 30)] + " " + Math.floor(seconds / 3600) + "°" + pad(Math.floor(seconds / 60) % 60) + "′" + pad(seconds % 60) + "″"
}
