const find = (s) => document.querySelector(s)
const day = new URLSearchParams(location.search).get('day')
const entry =
  [...document.querySelectorAll('nav a')].find((a) => a.querySelector('time').dateTime === day) ||
  find('nav a')
entry.setAttribute('aria-current', 'page')
find('h2').textContent = entry.querySelector('span').textContent
const { draw, description } = await import('./' + entry.dataset.art + '.js')
if (description) find('#description').textContent = description
const canvas = find('canvas'),
  ctx = canvas.getContext('2d'),
  button = find('button'),
  slider = find('input')
const end = Number(entry.dataset.duration)
slider.max = end
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let playing = !reduced.matches,
  t = 0,
  last = performance.now(),
  frame,
  x = 0,
  y = 0
function paint() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 2)
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d)
    canvas.height = Math.round(h * d)
  }
  ctx.setTransform(d, 0, 0, d, 0, 0)
  ctx.save()
  const line = draw(ctx, w, h, t, x, y)
  ctx.restore()
  if (find('#caption').textContent !== line) find('#caption').textContent = line
  slider.value = t
  const label = playing ? 'Pause' : t >= end ? 'Replay' : 'Play'
  if (button.textContent !== label) button.textContent = label
}
function tick(now) {
  t = Math.min(end, t + Math.min(0.1, (now - last) / 1000))
  last = now
  if (t >= end) playing = false
  paint()
  if (playing) frame = requestAnimationFrame(tick)
}
function play(on) {
  cancelAnimationFrame(frame)
  playing = on
  last = performance.now()
  paint()
  if (on) frame = requestAnimationFrame(tick)
}
button.onclick = () => {
  if (t >= end) t = 0
  play(!playing)
}
slider.oninput = () => {
  t = Number(slider.value)
  play(false)
}
canvas.onpointermove = (e) => {
  x = (e.offsetX / canvas.clientWidth) * 2 - 1
  y = (e.offsetY / canvas.clientHeight) * 2 - 1
}
reduced.onchange = () => play(false)
new ResizeObserver(paint).observe(canvas)
find('#controls').hidden = false
document.body.classList.add('enhanced')
play(playing)
