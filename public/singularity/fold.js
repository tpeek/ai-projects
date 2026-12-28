export const description =
  'One hundred ordinary beads reveal more possible protein sequences than atoms in the observable universe. A learned model crosses that impossible space without enumerating it, and one line quietly folds into a machine of life.'

const tau = Math.PI * 2
const alphabet = 'ACDEFGHIKLMNPQRSTVWY'
const colors = ['#ffbf69', '#74d3ff', '#ff718d', '#9cf08b', '#bc9cff']
const clamp = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
const phase = (t, start, length) => smooth((t - start) / length)
let seed = 20261228
const random = () => {
  seed = (seed * 48271) % 2147483647
  return seed / 2147483647
}
const stars = Array.from({ length: 1500 }, (_, i) => ({
  a: random() * tau,
  r: Math.sqrt(random()),
  z: random(),
  hue: i % 5,
}))
const ghosts = Array.from({ length: 72 }, () => ({
  x: random() * 2 - 1,
  y: random() * 2 - 1,
  s: 0.25 + random() * 0.75,
  p: random() * tau,
}))

function label(c, text, x, y, size, color = '#f8f5ed', align = 'center') {
  c.fillStyle = color
  c.font = `600 ${size}px ui-monospace, SFMono-Regular, Consolas, monospace`
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}

function beadLine(c, w, h, t, dissolve) {
  const margin = Math.min(34, w * 0.06)
  const y = h * 0.51
  const rows = w < 620 ? 4 : 2
  const perRow = 100 / rows
  const gap = (w - margin * 2) / (perRow - 1)
  const radius = Math.min(8, gap * 0.32)
  c.strokeStyle = `rgba(218,205,177,${0.75 * (1 - dissolve)})`
  c.lineWidth = 1.2
  for (let row = 0; row < rows; row++) {
    const rowY = y + (row - (rows - 1) / 2) * (radius * 3.2)
    c.beginPath()
    c.moveTo(margin - radius * 2, rowY)
    c.lineTo(w - margin + radius * 2, rowY)
    c.stroke()
    for (let j = 0; j < perRow; j++) {
      const i = row * perRow + j
      const reveal = phase(t, 0.2 + i * 0.027, 0.7)
      if (!reveal) continue
      const x = margin + j * gap
      const lift = dissolve * Math.sin(i * 2.399 + t) * h * 0.26
      c.globalAlpha = reveal * (1 - dissolve * 0.85)
      c.beginPath()
      c.arc(x, rowY + lift, radius * reveal, 0, tau)
      c.fillStyle = colors[i % colors.length]
      c.fill()
      if (radius > 4.8) label(c, alphabet[i % 20], x, rowY + lift + 0.3, radius * 0.92, '#0b1320')
    }
  }
  c.globalAlpha = 1
}

function universe(c, w, h, t, amount) {
  const cx = w / 2
  const cy = h * 0.49
  const scale = Math.min(w, h) * (0.12 + amount * 0.72)
  c.globalCompositeOperation = 'lighter'
  for (const star of stars) {
    const spiral = star.a + star.r * 8 + t * (0.025 + star.z * 0.012)
    const spread = scale * star.r * amount
    const x = cx + Math.cos(spiral) * spread
    const y = cy + Math.sin(spiral) * spread * 0.52
    c.globalAlpha = amount * (0.09 + star.z * 0.68)
    c.fillStyle = colors[star.hue]
    c.fillRect(x, y, 0.55 + star.z * 1.5, 0.55 + star.z * 1.5)
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
}

function ribbon(c, w, h, t, amount) {
  const cx = w / 2
  const cy = h * 0.5
  const size = Math.min(w, h) * (0.18 + amount * 0.36)
  const loops = 190
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (let layer = 0; layer < 3; layer++) {
    c.beginPath()
    for (let i = 0; i <= loops; i++) {
      const u = i / loops
      const grow = clamp(amount * 1.18 - u * 0.18)
      const a = u * tau * 4.6 + Math.sin(u * 17) * 0.46 + t * 0.025
      const knot = 0.34 + 0.2 * Math.sin(u * tau * 3)
      const x = cx + size * grow * (Math.cos(a) * knot + 0.36 * Math.cos(a * 0.43))
      const y = cy + size * grow * (Math.sin(a) * 0.48 + 0.28 * Math.sin(a * 0.71))
      if (!i) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.strokeStyle = layer === 0 ? '#07111d' : layer === 1 ? '#51d8ff' : '#fff4c2'
    c.globalAlpha = amount * (layer === 0 ? 0.9 : layer === 1 ? 0.5 : 0.88)
    c.lineWidth = layer === 0 ? 12 : layer === 1 ? 7 : 1.8
    c.stroke()
  }
  c.globalAlpha = 1
  for (let i = 0; i < 20; i++) {
    const u = (i + 0.5) / 20
    const a = u * tau * 4.6 + Math.sin(u * 17) * 0.46 + t * 0.025
    const knot = 0.34 + 0.2 * Math.sin(u * tau * 3)
    const x = cx + size * amount * (Math.cos(a) * knot + 0.36 * Math.cos(a * 0.43))
    const y = cy + size * amount * (Math.sin(a) * 0.48 + 0.28 * Math.sin(a * 0.71))
    c.beginPath()
    c.arc(x, y, 2.4, 0, tau)
    c.fillStyle = colors[i % colors.length]
    c.fill()
  }
}

export function draw(c, w, h, t) {
  const explode = phase(t, 6.5, 7)
  const cosmos = phase(t, 9, 8) * (1 - phase(t, 27, 5) * 0.72)
  const learned = phase(t, 22, 7)
  const fold = phase(t, 27, 6)
  const bg = c.createRadialGradient(w * 0.5, h * 0.48, 0, w * 0.5, h * 0.48, Math.max(w, h) * 0.78)
  bg.addColorStop(0, t < 9 ? '#1f2830' : '#101b2c')
  bg.addColorStop(1, '#03060c')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)

  c.globalAlpha = 0.22 * (1 - cosmos)
  c.fillStyle = '#b8a780'
  for (let i = 0; i < 90; i++) {
    c.fillRect((i * 83) % w, (i * 47) % h, 1, 1)
  }
  c.globalAlpha = 1
  beadLine(c, w, h, t, explode)
  universe(c, w, h, t, cosmos)

  if (t > 10 && t < 28) {
    const count = Math.min(100, Math.floor((t - 10) * 8))
    const exponent = Math.floor(count * Math.log10(20))
    label(
      c,
      `20 × 20 × 20 × … (${count || 1} places)`,
      w / 2,
      h * 0.18,
      Math.min(17, w * 0.036),
      '#a9bdd1',
    )
    label(c, `10^${exponent}`, w / 2, h * 0.28, Math.min(52, w * 0.108), '#fff1bd')
    if (t > 18) {
      const compare = phase(t, 18, 2)
      label(c, 'possible 100-bead chains', w / 2, h * 0.36, Math.min(14, w * 0.03), '#d3dfeb')
      c.globalAlpha = compare
      label(
        c,
        '≈10^80 atoms in the observable universe',
        w / 2,
        h * 0.78,
        Math.min(15, w * 0.031),
        '#77cfee',
      )
      c.globalAlpha = 1
    }
  }

  if (learned && !fold) {
    c.globalAlpha = learned * (1 - fold)
    for (const ghost of ghosts) {
      const x = w / 2 + ghost.x * w * 0.46
      const y = h / 2 + ghost.y * h * 0.38
      const r = ghost.s * 7
      c.strokeStyle = colors[Math.floor(ghost.s * 10) % colors.length]
      c.lineWidth = 0.8
      c.beginPath()
      for (let j = 0; j < 7; j++) {
        const a = ghost.p + j * 1.7
        const px = x + Math.cos(a) * r * (1 + j * 0.1)
        const py = y + Math.sin(a * 1.3) * r
        if (!j) c.moveTo(px, py)
        else c.lineTo(px, py)
      }
      c.stroke()
    }
    c.globalAlpha = 1
  }
  if (fold) ribbon(c, w, h, t, fold)

  if (t > 30) {
    const a = phase(t, 30, 2)
    c.globalAlpha = a
    label(c, 'ONE SEQUENCE', w / 2, h * 0.17, Math.min(14, w * 0.03), '#80dfff')
    label(c, 'ONE SHAPE', w / 2, h * 0.83, Math.min(14, w * 0.03), '#fff1bd')
    c.globalAlpha = 1
  }

  return t < 4
    ? 'One hundred beads. Twenty possible colors for each.'
    : t < 10
      ? 'It looks like a small enough choice.'
      : t < 17
        ? 'But the choices multiply.'
        : t < 22
          ? 'More possible chains than atoms in the observable universe.'
          : t < 27
            ? 'No machine can try them all.'
            : t < 32
              ? 'So it learned the grammar of folding.'
              : 'One line became a machine of life.'
}
