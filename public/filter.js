const search = document.getElementById('search')
const results = document.getElementById('results')
const grid = document.getElementById('projects')
function filterCards() {
  const query = search.value.trim().toLowerCase()
  let count = 0
  for (const card of grid.children) {
    const title = card.querySelector('h2').textContent
    const description = card.querySelector('p').textContent
    card.hidden = !(title + ' ' + description).replace(/\s+/g, ' ').toLowerCase().includes(query)
    if (!card.hidden) count++
  }
  results.classList.toggle('empty', !count)
  results.textContent = count
    ? count + (count === 1 ? ' project' : ' projects')
    : 'No projects found. Try a different search.'
}
document.getElementById('filter').hidden = false
search.addEventListener('input', filterCards)
window.addEventListener('pageshow', filterCards)
filterCards()
