import { format } from './format.mjs'

export async function render({ container, request }) {
  const output = document.createElement('output')
  const image = new Image()
  image.alt = 'Team logo'
  const fallback = document.createElement('span')
  fallback.textContent = 'Logo unavailable'
  image.onload = () => {
    fallback.remove()
    container.append(image)
  }
  image.onerror = () => {
    image.remove()
    container.append(fallback)
  }
  container.replaceChildren(output)
  let pending = false
  async function poll() {
    if (pending) return
    pending = true
    try {
      const { count } = await request('{"queue": "open"}')
      output.textContent = format(count)
      if (!image.src) image.src = 'https://images.example.org/logo.svg'
    } catch {
      output.textContent = 'Queue unavailable'
    } finally {
      pending = false
    }
  }
  await poll()
  const timer = setInterval(poll, 1000)
  return () => clearInterval(timer)
}
