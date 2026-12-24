const key = 'tiny-worlds.fables2.recent'
const limit = 100

// Mask the same interchangeable names, objects and places used during training.
// Match whole phrases first so "little brother" and "mother" fill the same slot.
export function makeHistory(words) {
  const slots = words
    .trim()
    .split('\n')
    .flatMap((line) =>
      line
        .slice(line.indexOf(' ') + 1)
        .trim()
        .split('|'),
    )
  if (!slots.every((slot) => /^[a-zA-Z ]+$/.test(slot))) throw Error('Invalid word list')
  const pattern = new RegExp(
    '\\b(?:' + slots.sort((a, b) => b.length - a.length).join('|') + ')\\b',
    'g',
  )
  let recent = []
  let persistent = true
  function read() {
    if (!persistent) return recent
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]')
      if (Array.isArray(saved))
        recent = saved
          .slice(-limit)
          .filter(
            (item) =>
              Number.isInteger(item?.seed) &&
              typeof item.opening === 'string' &&
              typeof item.ending === 'string',
          )
    } catch {
      persistent = false
      // Storage may be disabled. Keep the current session available in memory.
    }
    return recent
  }
  function describe(seed, text) {
    const [opening, ending] = text.replace(pattern, '_').split('. ')
    return { seed, opening, ending }
  }
  function remember(seed, text) {
    const entries = read().filter((item) => item.seed !== seed)
    recent = [...entries, describe(seed, text)].slice(-limit)
    try {
      if (persistent) localStorage.setItem(key, JSON.stringify(recent))
    } catch {
      persistent = false
      // Retain in-memory protection even if the browser cannot save it.
    }
  }
  function choose(generate, random) {
    const entries = read()
    for (let attempt = 0; attempt < 32; attempt++) {
      const seed = random()
      if (!seed || entries.some((item) => item.seed === seed)) continue
      const text = generate(seed)
      const { opening, ending } = describe(seed, text)
      if (ending && !entries.some((item) => item.opening === opening || item.ending === ending))
        return { seed, text }
    }
    return null
  }
  return { remember, choose }
}
