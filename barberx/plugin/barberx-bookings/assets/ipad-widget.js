// Barber X bookings widget for iPad and iPhone. Runs in the free Scriptable app.
// This copy is connected to your shop. Keep it on shop devices only.
const SITE = "{{SITE}}", KEY = "{{KEY}}", BOARD = "{{BOARD}}"

const INK = new Color("#14100d"), CARD = new Color("#2c241d"), BONE = new Color("#f1ece2"), DIM = new Color("#b9afa2"), ORANGE = new Color("#f4831f")
const fm = FileManager.local(), copy = fm.joinPath(fm.documentsDirectory(), "barberx-bookings.json")

async function load() {
  try {
    const r = new Request(SITE); r.headers = {"X-BX-Key": KEY}; r.timeoutInterval = 12
    const d = await r.loadJSON()
    if (r.response.statusCode === 401 || r.response.statusCode === 403) return {off: true}
    if (!d || !d.bookings) throw new Error("No bookings in the reply")
    fm.writeString(copy, JSON.stringify(d)); return d
  } catch (e) {
    if (fm.fileExists(copy)) { const d = JSON.parse(fm.readString(copy)); d.old = true; return d }
    return {none: true}
  }
}
function text(box, s, font, color, lines = 1) { const t = box.addText(String(s)); t.font = font; t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = .75; return t }
function clock(d, t) { const x = new Date((t + d.offset) * 1000), h = x.getUTCHours(); return (h % 12 || 12) + ":" + String(x.getUTCMinutes()).padStart(2, "0") + (h < 12 ? " am" : " pm") }

function build(d, size) {
  const w = new ListWidget(); w.backgroundColor = INK; w.url = BOARD; w.setPadding(16, 16, 14, 16)
  w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000)
  if (d.off || d.none) { text(w, "Barber X", Font.heavySystemFont(18), ORANGE); w.addSpacer(6); text(w, d.off ? "This tablet was disconnected. Make a new link in WordPress." : "No internet yet. Bookings will show here soon.", Font.systemFont(14), BONE, 4); return w }
  const now = Date.now() / 1000, sameDay = new Date((now + d.offset) * 1000).toISOString().slice(0, 10) === d.today
  const list = sameDay ? d.bookings.filter(b => (b.status === "booked" && b.end > now) || b.status === "arrived").sort((a, b) => a.start - b.start) : []
  const small = size === "small"

  const top = w.addStack(); top.centerAlignContent()
  text(top, small ? "Up next" : d.shop.name, Font.heavySystemFont(small ? 14 : 19), small ? DIM : BONE); top.addSpacer()
  if (!small) text(top, (size === "medium" && d.old ? "Offline, " : "") + list.length + " to go", Font.semiboldSystemFont(14), DIM)
  w.addSpacer(small ? 6 : 10)

  if (!list.length) { text(w, sameDay ? "Nobody else is booked today" : "Waiting for today's bookings", Font.boldSystemFont(small ? 16 : 20), BONE, 3); w.addSpacer() }
  else if (small) {
    const b = list[0]; text(w, b.time, Font.blackSystemFont(40), ORANGE); text(w, b.name, Font.boldSystemFont(17), BONE); text(w, b.service, Font.systemFont(13), DIM); w.addSpacer()
    text(w, list.length > 1 ? "Then " + list[1].time + " " + list[1].name : "Last one today", Font.mediumSystemFont(12), DIM)
  } else {
    const max = {medium: 2, large: 6, extraLarge: 12}[size] || 6, cols = size === "extraLarge" ? 2 : 1, rows = Math.ceil(max / cols), grid = w.addStack(); grid.spacing = 12
    for (let c = 0; c < cols; c++) {
      const part = list.slice(c * rows, (c + 1) * rows); if (!part.length && c) break
      const col = grid.addStack(); col.layoutVertically(); col.spacing = 6
      part.forEach((b, i) => {
        const hot = !c && !i, r = col.addStack(); r.centerAlignContent(); r.cornerRadius = 11; r.backgroundColor = hot ? ORANGE : CARD; r.setPadding(7, 12, 7, 12); r.spacing = 10
        const t = r.addStack(); t.size = new Size(68, 0); text(t, b.time, Font.blackSystemFont(21), hot ? INK : BONE); t.addSpacer()
        const m = r.addStack(); m.layoutVertically(); text(m, b.name, Font.boldSystemFont(15), hot ? INK : BONE); text(m, b.service + (b.with ? ", " + b.with : ""), Font.systemFont(12), hot ? new Color("#3d2206") : DIM)
        r.addSpacer(); if (b.status === "arrived") text(r, "Here", Font.boldSystemFont(12), hot ? INK : ORANGE)
      })
    }
    w.addSpacer(); const more = list.length - max
    if (size !== "medium") text(w, (more > 0 ? more + " more. " : "") + (d.old ? "Offline, last checked " : "Checked ") + clock(d, d.now), Font.systemFont(11), DIM)
  }
  return w
}

const data = await load(), size = config.widgetFamily || "large", widget = build(data, size)
if (config.runsInWidget) Script.setWidget(widget)
else if (size === "large") await widget.presentLarge()
Script.complete()
