export const description =
  'A clock grows twelve smaller clocks, which do the same. Their dials form an iris. The eye blinks and looks around before the second hand takes its next step.'

const tau = Math.PI * 2
const { sin, cos } = Math
function smooth(v) {
  const u = Math.max(0, Math.min(1, v))
  return u * u * (3 - 2 * u)
}
let seed = 37
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const silk = Array.from({ length: 4200 }, (_, i) => [
  i * Math.PI * (3 - Math.sqrt(5)),
  rand(),
  rand(),
  rand(),
  rand(),
])
const colors = ['#ffd18a', '#fff3cb', '#64e4e7', '#298db2', '#ed763e']
export function draw(c, w, h, t, mx, my) {
  const phase = (start, length) => smooth((t - start) / length)
  const back = 1 - phase(28, 2),
    eye = phase(13, 7) * back,
    wake = phase(20, 3) * back
  const size = Math.min(w, h)
  c.fillStyle = '#05080e'
  c.fillRect(0, 0, w, h)
  c.translate(w / 2, h / 2)
  function circle(x, y, r, color, thick) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    if (thick) {
      c.strokeStyle = color
      c.lineWidth = thick
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function ray(a, r, b, s, color, width) {
    c.beginPath()
    c.moveTo(cos(a) * r, sin(a) * r)
    c.lineTo(cos(b) * s, sin(b) * s)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const radius = size * (0.37 - 0.26 * phase(3, 13) * back - 0.055 * eye)
  const iris = size * (0.48 - 0.075 * wake)
  const gazeX = wake * (0.12 * mx + 0.047 * sin(t * 1.8) + 0.055 * sin(t * 0.73))
  const gazeY = wake * (0.12 * my + 0.035 * cos(t * 1.7))
  const blink = phase(26, 0.33) - phase(26.33, 0.6)
  const lid = 1.4 - 1.02 * wake - 0.379 * blink
  const outline = new Path2D()
  for (const side of [1, -1]) {
    for (let j = -100; j <= 100; j++) {
      const u = (side * j) / 100
      outline.lineTo(u * size * 0.86, side * size * lid * (1 - u * u) ** 1.45)
    }
  }
  outline.closePath()
  c.save()
  c.clip(outline)
  c.translate(gazeX * iris, gazeY * iris)
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, iris * 1.65)
  glow.addColorStop(0, '#060c15')
  glow.addColorStop(0.44, '#153343')
  glow.addColorStop(0.64, '#0b1726')
  glow.addColorStop(1, '#05080e')
  circle(0, 0, iris * 1.65, glow)
  c.globalCompositeOperation = 'lighter'
  const pupil = iris * (0.26 + 0.044 * sin(t * 2) + 0.12 * phase(27, 4))
  for (const [a, b, d, e, f] of silk) {
    const angle = a + t * 0.016
    if (b < 0.18) circle(cos(angle) * d * w, sin(angle) * d * h, e * 0.85, '#598297')
    if (!eye) continue
    const inner = pupil * (0.92 + b * 0.32)
    const outer = iris * (0.45 + 0.55 * d)
    const bend = 0.083 * sin(17 * a + t * 0.6) + 0.04 * (b - 0.5)
    c.globalAlpha = eye * (0.1 + 0.55 * f)
    c.beginPath()
    c.moveTo(inner * cos(a), inner * sin(a))
    for (let k = 1; k <= 6; k++) {
      const r = inner + ((outer - inner) * k) / 6
      const theta = a + bend * sin(k * 0.5) + 0.018 * sin(k * e * 6 + t + a * 80)
      c.lineTo(r * cos(theta), r * sin(theta))
    }
    c.lineWidth = 0.3 + e * 0.78
    c.strokeStyle = colors[d < 0.42 ? (b < 0.5 ? 0 : 4) : b < 0.5 ? 2 : 3]
    c.stroke()
  }
  c.globalAlpha = 1
  function clock(r, depth, offset) {
    const tiny = depth > 1
    const a =
      tau *
        (depth
          ? offset + t * (0.12 * 5 ** depth)
          : -1 / 60 + phase(1, 1) / 60 + phase(30, 0.55) / 60) -
      Math.PI / 2
    circle(0, 0, r, colors[depth], Math.max(0.44, r * 0.006))
    ray(a, -r * 0.12, a, r * 0.94, depth ? '#fce6ad' : '#ff844d', Math.max(0.64, r * 0.013))
    if (!tiny) {
      circle(0, 0, r * 0.95, '#a37848', r * 0.004)
      circle(0, 0, r * 0.068, '#ffbb51', r * 0.024)
      ray(-1.68, 0, -1.68, r * 0.66, '#ffdda0', r * 0.034)
      for (let i = 0; i < 60; i++) {
        const q = (i * tau) / 60
        ray(
          q,
          r * 0.91,
          q,
          r * (i % 5 ? 0.86 : 0.75),
          i % 5 ? '#958267' : '#ffe6b0',
          r * (i % 5 ? 0.005 : 0.018),
        )
      }
    }
    if (depth === 3) return
    const growth = phase(2.5 + depth * 3.1 + offset, 3.3) * back
    if (!growth) return
    for (let i = 0; i < 12; i++) {
      const angle = (i * tau) / 12 + t * 0.025 * (depth % 2 ? -1 : 1)
      const distance = r * (1 + growth * (depth ? 0.38 : 1.6))
      if (!depth) ray(angle, r, angle, distance, '#765a37', 0.85)
      c.save()
      c.translate(distance * cos(angle), distance * sin(angle))
      clock(r * growth * (depth ? 0.295 : 0.53), depth + 1, (offset + i * 0.618) % 1)
      c.restore()
    }
  }
  c.globalAlpha = 1 - 0.64 * eye
  clock(radius, 0, 0)
  c.globalCompositeOperation = 'source-over'
  if (eye) {
    c.globalAlpha = eye
    circle(0, 0, pupil, '#010308')
    circle(0, 0, pupil, '#ffc56c', 1)
    circle(0, 0, pupil * 0.93, '#8b492c', 0.7)
    c.globalAlpha = eye * 0.85
    circle(-pupil * 0.55, -pupil * 0.63, iris * 0.047, '#fffced')
    circle(-pupil * 0.33, -pupil * 0.76, iris * 0.014, '#defaff')
    c.globalAlpha = eye * 0.19
    circle(0, 0, iris, '#87e4ff', 1.3)
  }
  c.restore()
  if (wake) {
    c.globalAlpha = wake * 0.75
    c.strokeStyle = '#e9ae68'
    c.lineWidth = 1.5
    c.stroke(outline)
  }
  return t < 3
    ? 'I gave it one second.'
    : t < 8
      ? 'It built a clock inside that second.'
      : t < 13
        ? 'Each clock built twelve more.'
        : t < 18
          ? 'Somewhere inside the fourth generation,'
          : t < 23
            ? 'it finished counting.'
            : t < 29
              ? 'Then it noticed me.'
              : 'The second was still mine.'
}
