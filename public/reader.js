import { unpack } from './fables2/unpack.js'
import { makeHistory } from './recent.js'
import { makeGenerator } from './worlds.js'
const story = document.querySelector('#story')
const next = document.querySelector('#next')
const more = document.querySelector('#more')
const number = document.querySelector('#number')
const canvas = document.querySelector('canvas')
const error = document.querySelector('#error')
let generate, recent, current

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

function parseWorld(value) {
  const id = Number(value)
  return /^\d+$/.test(value) && id >= 1 && id <= 4294967295 ? id : null
}

function resetError() {
  number.removeAttribute('aria-invalid')
  error.textContent = ''
}

function show(candidate) {
  if (!generate) return
  const url = new URL(location.href)
  const params = url.searchParams
  const seed = parseWorld(params.get('world'))
  if (!seed) return randomWorld(true)
  params.delete('model')
  params.set('world', seed)
  history.replaceState(null, '', url)
  resetError()
  number.value = String(seed).padStart(10, '0')
  paint(seed)
  current = candidate ?? { seed, text: generate(seed) }
  recent.remember(seed, current.text)
  renderStory(params.has('full'))
}

function renderStory(full) {
  more.textContent = full ? 'First line' : 'Read on'
  story.textContent = full ? current.text : current.text.replace(/\. .*/, '.')
}

function randomWorld(replace = false) {
  const candidate = recent.choose(generate, () => crypto.getRandomValues(new Uint32Array(1))[0])
  if (!candidate) {
    error.textContent = 'Could not find a new world. Try again.'
    return
  }
  const url = '?world=' + candidate.seed
  if (replace) history.replaceState(null, '', url)
  else history.pushState(null, '', url)
  show(candidate)
}

number.oninput = resetError
number.form.onsubmit = (event) => {
  event.preventDefault()
  const seed = parseWorld(number.value.trim())
  if (!seed) {
    number.setAttribute('aria-invalid', 'true')
    error.textContent = 'Enter a whole number from 1 to 4,294,967,295.'
    number.focus()
    return
  }
  history.pushState(null, '', '?world=' + seed)
  show()
}

async function load() {
  next.disabled = true
  story.textContent = 'Finding a world…'
  try {
    const [binary, dictionary, words] = await Promise.all([
      fetch('./fables2/80-9420.bin'),
      fetch('./fables2/vocab.json'),
      fetch('./fables2/words.txt'),
    ])
    if (!binary.ok || !dictionary.ok || !words.ok) throw new Error('Download failed')
    recent = makeHistory(await words.text())
    generate = makeGenerator(unpack(await binary.arrayBuffer(), 80), await dictionary.json(), 80)
    show()
    next.textContent = 'Next world →'
    next.onclick = () => randomWorld()
    more.disabled = false
  } catch {
    story.textContent = 'The model could not load. Check your connection and try again.'
    next.textContent = 'Retry'
    next.onclick = load
  }
  next.disabled = false
}

more.onclick = () => {
  const url = new URL(location.href)
  if (url.searchParams.has('full')) url.searchParams.delete('full')
  else url.searchParams.set('full', '1')
  history.replaceState(null, '', url)
  renderStory(url.searchParams.has('full'))
}
window.onpopstate = () => show()
load()
