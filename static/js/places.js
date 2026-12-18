const field = document.getElementById("place")
const list = document.getElementById("place-results")
const lat = document.querySelector("[name=lat]")
const lon = document.querySelector("[name=lon]")
const zone = document.querySelector("[name=zone]")

let matches = []
let active = 0
let timer = 0
let request = 0

function closeList() {
  list.hidden = true
  field.setAttribute("aria-expanded", "false")
  matches = []
}

function choose(place) {
  field.value = place.label
  lat.value = place.lat
  lon.value = place.lon
  zone.value = place.zone
  closeList()
}

function mark() {
  ;[...list.querySelectorAll("button")].forEach((button, index) => {
    button.classList.toggle("active", index === active)
    button.setAttribute("aria-selected", index === active ? "true" : "false")
  })
}

function draw() {
  list.innerHTML = ""
  if (!matches.length) {
    closeList()
    return
  }
  matches.forEach((place, index) => {
    const button = document.createElement("button")
    button.type = "button"
    button.setAttribute("role", "option")
    const name = document.createElement("span")
    name.textContent = place.label
    const meta = document.createElement("small")
    meta.textContent = `${place.lat}, ${place.lon} · ${place.zone}`
    button.append(name, meta)
    button.onmouseenter = () => { active = index; mark() }
    button.onmousedown = event => event.preventDefault()
    button.onclick = () => choose(place)
    list.append(button)
  })
  mark()
  list.hidden = false
  field.setAttribute("aria-expanded", "true")
}

async function search(query) {
  const id = ++request
  if (query.trim().length < 2) {
    closeList()
    return
  }
  try {
    const response = await fetch("/places?q=" + encodeURIComponent(query))
    const result = await response.json()
    if (id !== request) return
    if (result.error) throw Error(result.error)
    matches = result.places || []
    active = 0
    if (!matches.length) {
      list.innerHTML = ""
      const empty = document.createElement("p")
      empty.textContent = "No matching city in GeoNames."
      list.append(empty)
      list.hidden = false
      field.setAttribute("aria-expanded", "true")
      return
    }
    draw()
  } catch (error) {
    if (id !== request) return
    list.innerHTML = ""
    const note = document.createElement("p")
    note.textContent = error.message
    list.append(note)
    list.hidden = false
  }
}

export function bindPlaces() {
  field.addEventListener("input", () => {
    clearTimeout(timer)
    timer = setTimeout(() => search(field.value), 180)
  })
  field.addEventListener("keydown", event => {
    if (list.hidden || !matches.length) return
    if (event.key === "ArrowDown") {
      event.preventDefault()
      active = (active + 1) % matches.length
      draw()
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      active = (active - 1 + matches.length) % matches.length
      draw()
    } else if (event.key === "Enter") {
      event.preventDefault()
      choose(matches[active])
    } else if (event.key === "Escape") {
      closeList()
    }
  })
  document.addEventListener("click", event => {
    if (!event.target.closest(".place-field")) closeList()
  })
}
