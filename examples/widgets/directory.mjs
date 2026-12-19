export async function render({ container, request }) {
  const { name, status, avatar } = await request(JSON.stringify({ directory: true }))
  container.ownerDocument.body.style.cssText = 'margin:0;background:#1b1b1b;color:#fff'
  const row = document.createElement('div')
  row.style.cssText =
    'display:flex;align-items:center;min-height:100vh;justify-content:center;gap:.6em;font:clamp(16px,5vw,42px) system-ui'
  const badge = document.createElement('span')
  badge.style.cssText =
    'display:grid;place-items:center;width:2em;height:2em;border-radius:50%;background:#374764;overflow:hidden;flex:none'
  badge.textContent = name[0]
  row.append(badge, document.createTextNode(`${name} · ${status}`))
  container.append(row)
  const image = new Image()
  image.alt = `Avatar for ${name}`
  image.style.width = '100%'
  image.onload = () => badge.replaceChildren(image)
  image.onerror = () => badge.setAttribute('aria-label', `Initial for ${name}`)
  image.src = avatar
}
