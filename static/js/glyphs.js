import { esc } from "./format.js"

export function planetGlyphs(items, box, {selected, highlight, showSign, showDegree, fontBase}) {
  const [x, y, w, h] = box
  const n = items.length
  if (!n) return ""
  const cols = n > 4 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const font = n >= 7 ? Math.max(8, fontBase - 3) : n >= 4 ? fontBase - 1 : fontBase
  let html = ""
  items.forEach((item, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const cx = x + (col + 0.5) * (w / cols)
    const cy = y + (row + 0.5) * (h / rows)
    const on = item.index === selected
    const nameFill = on ? "#95fff0" : highlight && item.changed ? "#f6cf87" : "#f3eee3"
    const signFill = highlight && item.changed ? "#f6cf87" : "#a1b2ca"
    const label = item.abbrev + (item.retro ? " ℞" : "")
    const place = showSign ? esc(item.signAbbr) + (showDegree ? " " + esc(item.degree) : "") : (showDegree ? esc(item.degree) : "")
    const sign = place ? `<tspan fill="${signFill}" dx="4">${place}</tspan>` : ""
    const rw = w / cols
    const stroke = on && highlight && item.changed ? "#f6cf87" : on ? "#95fff0" : "none"
    const body = `${esc(label)}${sign}`
    html += `<g class="body" data-index="${item.index}" tabindex="0" role="button" aria-label="${esc(item.aria)}">` +
      `<title>${esc(item.title)}</title>` +
      `<rect x="${cx - rw / 2 + 1}" y="${cy - (h / rows) / 2 + 1}" width="${Math.max(0, rw - 2)}" height="${Math.max(0, h / rows - 2)}" fill="${on ? "#196860" : "transparent"}" stroke="${stroke}" rx="6"/>` +
      `<text x="${cx}" y="${cy}" fill="${nameFill}" font-size="${font}">${body}</text></g>`
  })
  return html
}

export function bindBodies(svg, onSelect) {
  svg.querySelectorAll("g.body").forEach(node => {
    const index = Number(node.dataset.index)
    node.onclick = event => {
      event.stopPropagation()
      onSelect(index)
    }
    node.onkeydown = event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        onSelect(index)
      }
    }
  })
}
