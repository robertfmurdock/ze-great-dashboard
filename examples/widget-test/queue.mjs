export async function render({ container, request, config }) {
  container.style.cssText =
    'background:#172337;display:grid;place-content:center;height:100dvh;text-align:center;font:600 clamp(14px,10vmin,40px) system-ui;color:#cad4dc'
  const label = document.createElement('span')
  label.textContent = `Review ${config.resource}`
  const reading = document.createElement('output')
  reading.style.cssText =
    'font-size:clamp(18px,24vmin,88px);color:white;font-variant-numeric:tabular-nums'
  container.replaceChildren(label, reading)
  try {
    const { count } = await request('{"queue": "open"}')
    reading.textContent = `${count} open`
  } catch {
    reading.textContent = '⚠ Unavailable'
  }
}
