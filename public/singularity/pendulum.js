export const description =
  'Two ordinary pendulums swing from one pin. Their motion is perfectly determined, yet after a while no human eye can predict where the second weight will be.'

const g = 9.81
const l1 = 1
const l2 = 1
const m1 = 1
const m2 = 1
const dt = 0.008
let theta1 = 1.35
let theta2 = 1.34
let omega1 = 0
let omega2 = 0
let simulated = 0
let trail = []

function reset() {
  theta1 = 1.35
  theta2 = 1.34
  omega1 = 0
  omega2 = 0
  simulated = 0
  trail = []
}

function acceleration() {
  const delta = theta1 - theta2
  const denominator = 2 * m1 + m2 - m2 * Math.cos(2 * delta)
  const a1 =
    (-g * (2 * m1 + m2) * Math.sin(theta1) -
      m2 * g * Math.sin(theta1 - 2 * theta2) -
      2 * Math.sin(delta) * m2 * (omega2 * omega2 * l2 + omega1 * omega1 * l1 * Math.cos(delta))) /
    (l1 * denominator)
  const a2 =
    (2 *
      Math.sin(delta) *
      (omega1 * omega1 * l1 * (m1 + m2) +
        g * (m1 + m2) * Math.cos(theta1) +
        omega2 * omega2 * l2 * m2 * Math.cos(delta))) /
    (l2 * denominator)
  return [a1, a2]
}

function step() {
  const [a1, a2] = acceleration()
  omega1 += a1 * dt
  omega2 += a2 * dt
  theta1 += omega1 * dt
  theta2 += omega2 * dt
  simulated += dt
  if (Math.round(simulated / dt) % 2 === 0) trail.push([theta1, theta2])
  if (trail.length > 5200) trail.shift()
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

export function draw(c, w, h, t) {
  if (t < simulated) reset()
  while (simulated < t) step()
  const bg = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75)
  bg.addColorStop(0, '#1b1b2c')
  bg.addColorStop(1, '#04040a')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  const scale = Math.min(w, h) * 0.19
  const ox = w / 2
  const oy = h * 0.19
  const x1 = ox + Math.sin(theta1) * scale
  const y1 = oy + Math.cos(theta1) * scale
  const x2 = x1 + Math.sin(theta2) * scale
  const y2 = y1 + Math.cos(theta2) * scale
  const unruly = phase(t, 13, 15)
  c.save()
  c.lineWidth = Math.max(1, w * 0.002)
  c.strokeStyle = `rgba(239, 192, 112, ${0.12 + unruly * 0.25})`
  c.beginPath()
  for (let i = 0; i < trail.length; i++) {
    const [a, b] = trail[i]
    const tx1 = ox + Math.sin(a) * scale
    const ty1 = oy + Math.cos(a) * scale
    const tx2 = tx1 + Math.sin(b) * scale
    const ty2 = ty1 + Math.cos(b) * scale
    if (i === 0) c.moveTo(tx2, ty2)
    else c.lineTo(tx2, ty2)
  }
  c.stroke()
  c.restore()
  c.strokeStyle = '#d4d9da'
  c.lineWidth = Math.max(1.5, w * 0.003)
  c.beginPath()
  c.moveTo(ox, oy)
  c.lineTo(x1, y1)
  c.lineTo(x2, y2)
  c.stroke()
  c.fillStyle = '#f7e6b1'
  c.shadowColor = '#f7e6b1'
  c.shadowBlur = 16
  c.beginPath()
  c.arc(x1, y1, Math.max(4, w * 0.009), 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#78d9e2'
  c.beginPath()
  c.arc(x2, y2, Math.max(5, w * 0.012), 0, Math.PI * 2)
  c.fill()
  c.shadowBlur = 0
  c.fillStyle = '#c4c9cc'
  c.fillRect(ox - Math.max(20, w * 0.06), oy - 2, Math.max(40, w * 0.12), 4)
  if (unruly) {
    c.globalAlpha = unruly
    label(c, 'DETERMINISTIC', w / 2, h * 0.11, Math.min(15, w * 0.03), '#8ee6e8')
    label(c, 'NOT PREDICTABLE', w / 2, h * 0.88, Math.min(15, w * 0.03), '#ffe6a4')
    c.globalAlpha = 1
  }
  label(c, `${simulated.toFixed(1)} SECONDS`, w / 2, h * 0.18, Math.min(17, w * 0.034), '#c5d1d4')
  return t < 7
    ? 'Two pendulums. One pin. Nothing mysterious.'
    : t < 15
      ? 'The first swing is easy to follow.'
      : t < 25
        ? 'A tiny difference becomes a different future.'
        : t < 33
          ? 'The equations still know exactly where it is.'
          : 'It is not random. It is beyond our reach.'
}
