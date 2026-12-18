import { incidents } from './runtime.js'

export async function render({ container, request }) {
  const button = document.createElement('button')
  button.textContent = 'Open chart'
  const detail = document.createElement('p')
  detail.hidden = true
  container.append(`${import.meta.env.LABEL} ${incidents.at(-1)} incidents`, button, detail)
  console.log('summary rendered')
  let loaded = import.meta.env.EAGER ? await load(request) : undefined
  button.onclick = async () => {
    detail.hidden = !detail.hidden
    button.textContent = detail.hidden ? 'Open chart' : 'Close chart'
    if (detail.hidden) return
    try {
      loaded ??= load(request)
      detail.textContent = (await loaded).plot(incidents)
    } catch (error) {
      console.log(String(error))
      detail.textContent = 'Chart unavailable'
    }
  }
}
async function load(request) {
  if (!import.meta.env.OPTIONAL) return import('./chart.js')
  const bytes = await request(import.meta.env.OPTIONAL)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }))
  try {
    return await import(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}
