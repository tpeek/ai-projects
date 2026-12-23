import { makeGenerator } from './worlds.js'
const story = document.querySelector('#story')
const next = document.querySelector('#next')
const more = document.querySelector('#more')
const number = document.querySelector('#number')
const canvas = document.querySelector('canvas')
let generate

// A seeded landscape accompanies each permalink, independent of model sampling.
function paint(seed) {
  const ctx = canvas.getContext('2d')
  const random = () => (seed = (Math.imul(seed, 22695477) + 1) >>> 0) / 4294967296
  const hue = 150 + Math.floor(random() * 175)
  const sky = ctx.createLinearGradient(0, 0, 0, 430)
  sky.addColorStop(0, `hsl(${hue} 46% 19%)`)
  sky.addColorStop(0.63, `hsl(${hue + 25} 46% 68%)`)
  sky.addColorStop(1, '#ffc68b')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1280, 450)
  ctx.fillStyle = '#fff1c9'
  for (let i = 0; i < 110; i++) {
    const size = random() * 3 + 0.8
    ctx.fillRect(random() * 1280, random() * 300, size, size)
  }
  ctx.beginPath()
  ctx.arc(250 + random() * 780, 160 + random() * 70, 60 + random() * 65, 0, 2 * Math.PI)
  ctx.fill()
  for (let layer = 0; layer < 5; layer++) {
    ctx.fillStyle = `hsl(${hue + layer * 3} 39% ${49 - layer * 10}%)`
    ctx.beginPath()
    ctx.moveTo(0, 450)
    const phase = random() * 6
    let noise = 0
    for (let x = 0; x <= 1280; x += 2) {
      noise = noise * 0.97 + random() * 6 - 3
      const y =
        255 + layer * 42 + Math.sin(x / 152 + phase) * 43 + Math.cos(x / 54 + phase) * 16 + noise
      ctx.lineTo(x, y)
      if (layer === 3 && random() < 0.23) {
        const h = random() * 39
        ctx.lineTo(x - 6, y)
        ctx.lineTo(x, y - h)
        ctx.lineTo(x + 6, y)
      }
    }
    ctx.lineTo(1280, 450)
    ctx.fill()
  }
}

function show() {
  const params = new URLSearchParams(location.search)
  let seed = Number(params.get('world'))
  if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295) {
    seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1
    history.replaceState(null, '', '?world=' + seed)
  }
  const full = params.has('full')
  story.textContent = generate(seed, full ? 2 : 1)
  number.textContent = 'World ' + seed
  paint(seed)
  more.textContent = full ? 'First line' : 'Read on'
}
async function load() {
  next.disabled = true
  try {
    const [binary, dictionary] = await Promise.all([fetch('./worlds.bin'), fetch('./worlds.json')])
    if (!binary.ok || !dictionary.ok) throw new Error('Download failed')
    generate = makeGenerator(new Float32Array(await binary.arrayBuffer()), await dictionary.json())
    show()
    window.onpopstate = show
    next.onclick = () => {
      history.pushState(null, '', location.pathname)
      show()
    }
    more.onclick = () => {
      const url = new URL(location.href)
      if (url.searchParams.has('full')) url.searchParams.delete('full')
      else url.searchParams.set('full', '1')
      history.replaceState(null, '', url)
      show()
    }
    next.textContent = 'Next world →'
    more.disabled = false
  } catch {
    story.textContent = 'The model could not load. Check your connection and try again.'
    next.textContent = 'Retry'
    next.onclick = load
  }
  next.disabled = false
}
load()
