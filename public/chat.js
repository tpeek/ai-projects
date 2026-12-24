const form = document.querySelector('form')
const input = document.querySelector('input')
const send = form.querySelector('button')
const clear = document.querySelector('#clear')
const messages = document.querySelector('#messages')
const status = document.querySelector('#status')
const history = []
const picker = document.querySelector('#model')
const hint = document.querySelector('#hint')
const hints = {
  veyra: hint.textContent,
  supra: 'A small alternative for short instructions. Replies can be unreliable.',
  smol: 'Try short questions and follow-ups with a mid-sized download.',
  smol360: 'A larger version of SmolLM2. Uses more memory than the 135M model.',
  qwen: 'Largest download. Try questions in different languages.',
}
hint.textContent = hints[picker.value]
let worker
picker.onchange = () => {
  worker?.terminate()
  worker = null
  hint.textContent = hints[picker.value]
  status.textContent = history.length
    ? 'Model changed. Your conversation continues.'
    : 'This tiny model can make mistakes.'
}
function bubble(role, text) {
  const p = document.createElement('p')
  p.className = role
  p.textContent = text
  messages.append(p)
  return p
}
function ready() {
  send.textContent = 'Send'
  input.readOnly = false
  picker.disabled = false
  input.focus()
}
clear.onclick = () => {
  worker?.terminate()
  worker = null
  messages.replaceChildren()
  history.length = 0
  input.value = ''
  clear.disabled = true
  status.textContent = 'Chat cleared.'
  ready()
}
form.onsubmit = (event) => {
  event.preventDefault()
  if (input.readOnly) {
    worker.terminate()
    worker = null
    messages.lastElementChild.remove()
    messages.lastElementChild.remove()
    status.textContent = 'Stopped. Edit or resend your message.'
    ready()
    return
  }
  const content = input.value.trim()
  if (!content) return
  const prompt = { role: 'user', content }
  const question = bubble('user', content)
  const answer = bubble('assistant', '')
  input.readOnly = true
  picker.disabled = true
  send.textContent = 'Stop'
  clear.disabled = false
  status.textContent = worker ? 'Thinking…' : 'Loading model…'
  form.scrollIntoView({ block: 'nearest' })
  function fail() {
    worker?.terminate()
    worker = null
    question.remove()
    answer.remove()
    status.textContent =
      'Couldn’t run the model. Check your connection and available memory, then try again.'
    ready()
  }
  try {
    worker ??= new Worker('./model.js', { type: 'module' })
    worker.onerror = fail
    worker.onmessage = ({ data }) => {
      if (data.failed) return fail()
      if (data.status) status.textContent = data.status
      if (data.text) {
        answer.append(data.text)
        form.scrollIntoView({ block: 'nearest' })
      }
      if (data.done) {
        if (!answer.textContent.trim()) return fail()
        history.push(prompt, { role: 'assistant', content: answer.textContent })
        input.value = ''
        status.textContent = 'Reply complete.'
        ready()
      }
    }
    worker.postMessage({ model: picker.value, messages: [...history.slice(-4), prompt] })
  } catch {
    fail()
  }
}
