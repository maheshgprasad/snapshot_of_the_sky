export function renderWheel(svg, readout, {data, view, selected, signs, degree, onSelect}) {
  const asc = data.cusps[0].x
  const point = (x, r) => {
    const a = (x - asc) * Math.PI / 180
    return [-r * Math.cos(a), r * Math.sin(a)]
  }
  const pos = (x, r) => {
    const [a, b] = point(x, r)
    return `x="${a}" y="${b}"`
  }
  const line = (x, r, t, color = "#384961") => `<path stroke="${color}" d="M${point(x, r)} L${point(x, t)}"/>`
  const label = (x, r, s) => `<text ${pos(x, r)}>${s}</text>`
  let html = [248, 209, 192, 86, 55].map(r => `<circle r="${r}" stroke="#41536c" fill="none"/>`).join("")
  for (let x = 0; x < 360; x++) html += line(x, x % 5 ? 205 : 199, x % 30 ? 209 : 248)
  signs.forEach((s, i) => html += label(i * 30 + 15, 228, s.slice(0, 3).toUpperCase()))
  data.cusps.forEach(({x}, i) => {
    const next = data.cusps[(i + 1) % 12].x
    html += line(x, 55, 192, i % 3 ? "#354b68" : "#bd9b60") + label(x + (next - x + 360) % 360 / 2, 70, i + 1)
  })
  html += `<text y="-10" style="fill:#efcb8b;font:20px Georgia">Earth</text><text y="13">${view === "natal" ? "Birth" : "Transit"}</text>`
  const used = []
  data[view].forEach(({x}) => {
    let a, b
    search: for (let k = 0; k < 180; k++) {
      for (const r of [167, 135, 103]) {
        ;[a, b] = point(x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 4, r)
        if (used.every(([u, v]) => Math.hypot(a - u, b - v) > 31)) break search
      }
    }
    used.push([a, b])
    const [u, v] = point(x, 192)
    html += `<path stroke="#ad976f" d="M${u},${v} L${a},${b}"/><circle cx="${u}" cy="${v}" r="3" fill="#ffda92"/>`
  })
  used.forEach(([a, b], i) => {
    const name = data[view][i].name
    html += `<g tabindex="0" role="button" aria-label="${name}" transform="translate(${a} ${b})"><title>${name}</title><circle r="15" fill="${i === selected ? "#196860" : "#192b45"}" stroke="${i === selected ? "#95fff0" : "#d4b37a"}"/><text>${name.slice(0, 2)}</text></g>`
  })
  svg.innerHTML = html
  svg.querySelectorAll("g").forEach((g, i) => {
    g.onclick = () => onSelect(i)
    g.onkeydown = e => { if (e.key === "Enter" || e.key === " ") g.onclick() }
  })
  const p = data[view][selected]
  readout.textContent = [p.name, degree(p.x), p.star[0] + " Pada " + p.star[1], "House " + p.house].join(" · ")
}
