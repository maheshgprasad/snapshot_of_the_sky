export function dashaPrintHtml(periods, levels, date) {
  return periods.map((rows, i) => {
    const body = rows.map(([n, a, b, on]) =>
      `<tr class="${on ? "active" : ""}"><td>${n}</td><td>${date(a)}</td><td>${date(b)}</td></tr>`).join("")
    return `<h3>${levels[i]}</h3><table><tr><th>Lord</th><th>Starts</th><th>Ends</th></tr>${body}</table>`
  }).join("")
}

export function renderDasha({data, level, zone, levels, onLevel}) {
  const cards = document.getElementById("cards")
  const timeline = document.getElementById("timeline")
  const note = document.getElementById("note")
  const fmt = new Intl.DateTimeFormat("en-GB", {timeZone: zone, day: "numeric", month: "short", year: "numeric"})
  const date = t => fmt.format(t * 1000)
  const full = t => new Date(t * 1000).toLocaleString("en-GB", {timeZone: zone})
  cards.innerHTML = data.periods.map((rows, i) => {
    const [name, a, b] = rows.find(row => row[3])
    return `<button type="button" class="card ${level === i ? "active" : ""}"><small>${levels[i]}</small><div class="row"><strong>${name}</strong>${date(a)} – ${date(b)}</div></button>`
  }).join("")
  cards.querySelectorAll("button").forEach((el, i) => el.onclick = () => onLevel(i))
  timeline.innerHTML = `<table><tr><th>Lord</th><th>Starts</th><th>Ends</th></tr>` + data.periods[level].map(([n, a, b, on]) => `<tr class="${on ? "active" : ""}"><td>${n}</td><td>${date(a)}</td><td>${date(b)}</td></tr>`).join("") + "</table>"
  document.getElementById("dasha-print").innerHTML = dashaPrintHtml(data.periods, levels, date)
  const [, a, b] = data.periods[level].find(row => row[3])
  note.textContent = levels[level] + " from " + full(a) + " until " + full(b) + " (" + zone + "). Select a card to see its sequence."
  timeline.scrollTop = Math.max(0, timeline.querySelector(".active").offsetTop - timeline.querySelector("table").offsetTop - 100)
}
