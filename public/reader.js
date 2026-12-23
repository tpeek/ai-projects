import { makeGenerator } from './worlds.js'
const story = document.querySelector('#story')
const next = document.querySelector('#next')
const more = document.querySelector('#more')
const number = document.querySelector('#number')
const canvas = document.querySelector('canvas')
const picker = document.querySelector('#model')
const models = new Map()
const widths = new Map([
  ['worlds', 56],
  ['almanac', 56],
  ['fables', 72],
])
let request = 0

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

async function getModel(name) {
  if (!models.has(name)) {
    const [binary, dictionary] = await Promise.all([
      fetch('./' + name + '.bin'),
      fetch('./' + name + '.json'),
    ])
    if (!binary.ok || !dictionary.ok) throw new Error('Download failed')
    models.set(
      name,
      makeGenerator(
        new Float32Array(await binary.arrayBuffer()),
        await dictionary.json(),
        widths.get(name),
      ),
    )
  }
  return models.get(name)
}

async function show() {
  const current = ++request
  const url = new URL(location.href)
  const params = url.searchParams
  // Existing world links predate the picker and must keep their original text.
  const requested = params.get('model')
  const fallback = !params.has('model') && params.has('world') ? 'worlds' : 'almanac'
  const name = widths.has(requested) ? requested : fallback
  picker.value = name
  let seed = Number(params.get('world'))
  if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295) {
    seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1
    params.set('world', seed)
    params.set('model', name)
    history.replaceState(null, '', url)
  }
  number.textContent = 'World ' + seed
  paint(seed)
  const full = params.has('full')
  next.disabled = more.disabled = true
  story.textContent = 'Finding a world…'
  try {
    const generate = await getModel(name)
    if (current !== request) return
    story.textContent = generate(seed, full ? 2 : 1)
    next.textContent = 'Next world →'
    more.textContent = full ? 'First line' : 'Read on'
    more.disabled = false
    next.onclick = () => {
      history.pushState(null, '', '?model=' + name)
      show()
    }
  } catch {
    if (current !== request) return
    story.textContent = 'The model could not load. Check your connection and try again.'
    next.textContent = 'Retry'
    next.onclick = show
  }
  next.disabled = false
}

picker.onchange = () => {
  const url = new URL(location.href)
  url.searchParams.set('model', picker.value)
  history.replaceState(null, '', url)
  show()
}
more.onclick = () => {
  const url = new URL(location.href)
  if (url.searchParams.has('full')) url.searchParams.delete('full')
  else url.searchParams.set('full', '1')
  history.replaceState(null, '', url)
  show()
}
window.onpopstate = show
show()
