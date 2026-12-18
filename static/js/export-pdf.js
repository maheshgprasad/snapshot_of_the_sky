export function chosenKeys(boxes) {
  return [...boxes].filter(box => box.checked).map(box => box.dataset.export)
}

export function applyPrintSelection(sections, chosen) {
  const keep = new Set(chosen)
  sections.forEach(section => {
    section.classList.toggle("print-omit", !keep.has(section.dataset.print))
  })
  return chosen.length > 0
}

export function bindExport() {
  const button = document.getElementById("export-pdf")
  const note = document.getElementById("export-note")
  const banner = document.getElementById("print-banner")
  button.onclick = () => {
    const boxes = document.querySelectorAll("#export [data-export]")
    const sections = document.querySelectorAll("[data-print]")
    const chosen = chosenKeys(boxes)
    if (!applyPrintSelection(sections, chosen)) {
      note.textContent = "Select at least one part of the chart to export."
      return
    }
    note.textContent = ""
    const place = document.getElementById("place").value
    const birth = document.querySelector("[name=birth]").value.replace("T", " ")
    const zone = document.querySelector("[name=zone]").value
    const mode = document.querySelector("[name=mode]").value
    const snapshot = document.getElementById("target").value.replace("T", " ")
    const asc = document.getElementById("asc").textContent
    banner.textContent = ["Snapshot of the Sky", place, birth, zone, mode, "Snapshot " + snapshot, asc].filter(Boolean).join("  ·  ")
    const clear = () => {
      sections.forEach(section => section.classList.remove("print-omit"))
      window.removeEventListener("afterprint", clear)
    }
    window.addEventListener("afterprint", clear)
    window.print()
  }
}
