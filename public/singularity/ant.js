export const description =
  'A tiny ant follows two rules on an empty grid. For a long time its trail looks like noise. Then, without changing the rules, it builds a road that repeats forever.'

const N = 420
const mid = N >> 1
let cells = new Uint8Array(N * N)
let antX = mid
let antY = mid
let direction = 0
let simulated = 0
const trail = []
const headings = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
function reset() {
  cells = new Uint8Array(N * N)
  antX = mid
  antY = mid
  direction = 0
  simulated = 0
  trail.length = 0
}
function step() {
  const index = antY * N + antX
  if (cells[index]) direction = (direction + 3) % 4
  else direction = (direction + 1) % 4
  cells[index] ^= 1
  if (simulated % 11 === 0) trail.push([antX, antY])
  antX = (antX + headings[direction][0] + N) % N
  antY = (antY + headings[direction][1] + N) % N
  simulated++
}
function targetSteps(t) {
  if (t < 8) return Math.floor((t / 8) * 500)
  if (t < 28) return 500 + Math.floor(((t - 8) / 20) * 9477)
  return 9977 + Math.floor(((t - 28) / 10) * 1500)
}
const clamp = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
const phase = (t, start, duration) => smooth((t - start) / duration)
function text(c, value, x, y, size, color = '#f4f1e9') {
  c.fillStyle = color
  c.font = `600 ${size}px ui-monospace, SFMono-Regular, Consolas, monospace`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(value, x, y)
}
function drawGrid(c, w, h, t) {
  const steps = targetSteps(t)
  if (steps < simulated) reset()
  while (simulated < steps) step()
  const size = Math.min(w, h) * 0.74
  const left = (w - size) / 2
  const top = (h - size) / 2
  const cell = size / N
  c.fillStyle = '#05080d'
  c.fillRect(left, top, size, size)
  const maturity = phase(t, 24, 8)
  for (let i = 0; i < N * N; i++) {
    if (!cells[i]) continue
    const x = left + (i % N) * cell
    const y = top + Math.floor(i / N) * cell
    c.fillStyle = maturity > 0.2 ? '#67d9df' : '#d5a85f'
    c.globalAlpha = 0.42 + maturity * 0.48
    c.fillRect(x, y, Math.max(1, cell + 0.18), Math.max(1, cell + 0.18))
  }
  c.globalAlpha = 1
  c.strokeStyle = 'rgba(166,190,196,.12)'
  c.lineWidth = 1
  c.strokeRect(left, top, size, size)
  const ax = left + (antX + 0.5) * cell
  const ay = top + (antY + 0.5) * cell
  c.save()
  c.translate(ax, ay)
  c.rotate((direction * Math.PI) / 2)
  c.fillStyle = '#fff5bf'
  c.shadowColor = '#fff5bf'
  c.shadowBlur = 14
  c.beginPath()
  c.moveTo(0, -Math.max(5, cell * 4))
  c.lineTo(Math.max(4, cell * 2.4), Math.max(5, cell * 3))
  c.lineTo(-Math.max(4, cell * 2.4), Math.max(5, cell * 3))
  c.closePath()
  c.fill()
  c.restore()
  const highway = phase(t, 28, 7)
  if (highway) {
    c.globalAlpha = highway
    text(c, 'THE RULES NEVER CHANGED', w / 2, h * 0.12, Math.min(15, w * 0.03), '#8ee6e8')
    text(c, '104 steps repeat forever', w / 2, h * 0.88, Math.min(15, w * 0.03), '#ffe6a4')
    c.globalAlpha = 1
  }
  text(c, `${steps.toLocaleString()} STEPS`, w / 2, h * 0.18, Math.min(17, w * 0.034), '#c5d1d4')
}
export function draw(c, w, h, t) {
  const bg = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75)
  bg.addColorStop(0, '#16252a')
  bg.addColorStop(1, '#030508')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  drawGrid(c, w, h, t)
  return t < 5
    ? 'One ant. Two rules. An empty world.'
    : t < 12
      ? 'It turns, flips a square, and walks on.'
      : t < 22
        ? 'For thousands of steps, the trail means nothing to us.'
        : t < 29
          ? 'Then the noise finds a direction.'
          : 'It built a highway it could not have imagined.'
}
