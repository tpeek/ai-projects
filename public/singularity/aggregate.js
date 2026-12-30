export const description =
  'A seed waits in an empty field. Particles wander with no plan, then stick one at a time until chance has assembled a tree.'

const N = 180
const mid = N >> 1
const dirs = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
let cells = new Uint8Array(N * N)
let points = []
let particles = 0
let randomState = 0xdec30d30
let maxRadius = 0

const random = () => {
  randomState = (randomState * 1664525 + 1013904223) >>> 0
  return randomState / 4294967296
}

function reset() {
  cells = new Uint8Array(N * N)
  cells[mid * N + mid] = 1
  points = [[mid, mid]]
  particles = 0
  randomState = 0xdec30d30
  maxRadius = 0
}

reset()

function occupiedNear(x, y) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue
      if (cells[(y + dy) * N + x + dx]) return true
    }
  }
  return false
}

function addParticle() {
  const radius = Math.min(N * 0.46, 6 + maxRadius + 4)
  const limit = Math.min(N * 0.48, radius + 12)
  for (let attempt = 0; attempt < 80; attempt++) {
    const angle = random() * Math.PI * 2
    let x = Math.round(mid + Math.cos(angle) * radius)
    let y = Math.round(mid + Math.sin(angle) * radius)
    for (let walk = 0; walk < 18000; walk++) {
      if (x < 2 || x > N - 3 || y < 2 || y > N - 3) break
      if (Math.hypot(x - mid, y - mid) > limit) break
      if (occupiedNear(x, y)) {
        const index = y * N + x
        if (!cells[index]) {
          cells[index] = 1
          points.push([x, y])
          maxRadius = Math.max(maxRadius, Math.hypot(x - mid, y - mid))
          return true
        }
      }
      const direction = dirs[Math.floor(random() * dirs.length)]
      x += direction[0]
      y += direction[1]
    }
  }
  return false
}

function targetParticles(t) {
  if (t < 7) return Math.floor((t / 7) * 18)
  if (t < 27) return 18 + Math.floor(((t - 7) / 20) * 1182)
  return 1200 + Math.floor(((t - 27) / 11) * 1200)
}

const clamp = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
const phase = (t, start, duration) => smooth((t - start) / duration)

function label(c, value, x, y, size, color = '#f4f1e9') {
  c.fillStyle = color
  c.font = `600 ${size}px ui-monospace, SFMono-Regular, Consolas, monospace`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(value, x, y)
}

function drawCluster(c, w, h, t) {
  const total = targetParticles(t)
  if (total < particles) reset()
  while (particles < total) {
    if (addParticle()) particles++
  }
  const size = Math.min(w, h) * 0.72
  const left = (w - size) / 2
  const top = (h - size) / 2
  const cell = size / N
  c.fillStyle = '#05080d'
  c.fillRect(left, top, size, size)
  const maturity = phase(t, 23, 8)
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i]
    c.fillStyle = i > points.length * 0.7 ? '#7be0e6' : '#e8b968'
    c.globalAlpha = 0.42 + maturity * 0.52
    c.fillRect(left + x * cell, top + y * cell, Math.max(1, cell + 0.3), Math.max(1, cell + 0.3))
  }
  c.globalAlpha = 1
  c.strokeStyle = 'rgba(166,190,196,.12)'
  c.lineWidth = 1
  c.strokeRect(left, top, size, size)
  const seed = points[0]
  c.fillStyle = '#fff5bf'
  c.shadowColor = '#fff5bf'
  c.shadowBlur = 15
  c.beginPath()
  c.arc(
    left + (seed[0] + 0.5) * cell,
    top + (seed[1] + 0.5) * cell,
    Math.max(2, cell * 1.7),
    0,
    Math.PI * 2,
  )
  c.fill()
  c.shadowBlur = 0
  if (maturity) {
    c.globalAlpha = maturity
    label(c, 'NO BLUEPRINT', w / 2, h * 0.12, Math.min(15, w * 0.03), '#8ee6e8')
    label(c, 'ONLY PARTICLES THAT STUCK', w / 2, h * 0.88, Math.min(15, w * 0.03), '#ffe6a4')
    c.globalAlpha = 1
  }
  label(
    c,
    `${particles.toLocaleString()} PARTICLES`,
    w / 2,
    h * 0.18,
    Math.min(17, w * 0.034),
    '#c5d1d4',
  )
}

export function draw(c, w, h, t) {
  const bg = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75)
  bg.addColorStop(0, '#1a2528')
  bg.addColorStop(1, '#030508')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  drawCluster(c, w, h, t)
  return t < 5
    ? 'A seed waits in an empty field.'
    : t < 13
      ? 'Each particle wanders without a plan.'
      : t < 23
        ? 'They do not know the shape they are making.'
        : t < 31
          ? 'Then the randomness begins to look intentional.'
          : 'A tree has assembled itself from footsteps.'
}
