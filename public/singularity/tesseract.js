export const description =
  'A cube has six faces. Rotate this one far enough and a fourth direction becomes visible.'

const vertices = []
for (let i = 0; i < 16; i += 1) {
  vertices.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1])
}
const edges = []
for (let i = 0; i < 16; i += 1) {
  for (let bit = 1; bit <= 8; bit <<= 1) if ((i & bit) === 0) edges.push([i, i | bit])
}
const clamp = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
const phase = (t, start, span) => smooth((t - start) / span)

function rotate(point, a, b, angle) {
  const out = point.slice()
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  out[a] = point[a] * c - point[b] * s
  out[b] = point[a] * s + point[b] * c
  return out
}

function label(c, text, x, y, size, color) {
  c.fillStyle = color
  c.font = '600 ' + size + 'px ui-monospace, SFMono-Regular, Consolas, monospace'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}

export function draw(c, w, h, t) {
  const reveal = phase(t, 7, 16)
  const angle = t * 0.38
  const radius = Math.min(w, h) * (0.23 + reveal * 0.06)
  const cx = w / 2
  const cy = h / 2
  const bg = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7)
  bg.addColorStop(0, '#171d32')
  bg.addColorStop(1, '#05070d')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  const projected = vertices.map((point) => {
    let p = rotate(point, 0, 3, angle)
    p = rotate(p, 1, 2, angle * 0.73)
    p = rotate(p, 0, 2, angle * 0.31)
    const depth = 3.8 - p[3] * (0.7 + reveal * 0.9)
    return [cx + (p[0] / depth) * radius * 2.2, cy + (p[1] / depth) * radius * 2.2, p[2], p[3]]
  })
  c.lineCap = 'round'
  for (const [a, b] of edges) {
    const p = projected[a]
    const q = projected[b]
    const fourth = Math.max(0, (p[3] + q[3] + 2) / 4)
    c.strokeStyle =
      'rgba(' +
      Math.round(130 + fourth * 90) +
      ', ' +
      Math.round(205 - fourth * 45) +
      ', 255, ' +
      (0.32 + fourth * 0.5) +
      ')'
    c.lineWidth = Math.max(1, w * (0.0015 + fourth * 0.001))
    c.beginPath()
    c.moveTo(p[0], p[1])
    c.lineTo(q[0], q[1])
    c.stroke()
  }
  for (const p of projected) {
    c.fillStyle = p[3] > 0 ? '#ffe4a6' : '#75d9ff'
    c.shadowColor = c.fillStyle
    c.shadowBlur = 10
    c.beginPath()
    c.arc(p[0], p[1], Math.max(2.5, w * 0.005), 0, Math.PI * 2)
    c.fill()
  }
  c.shadowBlur = 0
  if (reveal > 0) {
    c.globalAlpha = reveal
    label(c, 'A FOURTH DIRECTION', cx, h * 0.11, Math.min(15, w * 0.03), '#86e5ff')
    label(c, 'IS NOT A PLACE', cx, h * 0.89, Math.min(15, w * 0.03), '#ffe0a0')
    c.globalAlpha = 1
  }
  label(c, String(t.toFixed(1)) + ' SECONDS', cx, h * 0.18, Math.min(17, w * 0.034), '#cbd6df')
  return t < 7
    ? 'A cube. Six faces. Nothing unfamiliar.'
    : t < 16
      ? 'The cube is turning, but not around any edge you know.'
      : t < 27
        ? 'Two cubes occupy the same shadow.'
        : 'It is still one object. Your eyes are the thing that is missing.'
}
