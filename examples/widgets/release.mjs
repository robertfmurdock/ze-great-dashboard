export function render({ container, config, data, onData }) {
  const title = document.createElement('h2')
  title.textContent = config.product
  title.style.cssText = 'margin:0;font:600 clamp(14px,5vw,12vh) system-ui;letter-spacing:.08em'
  const version = document.createElement('output')
  version.style.cssText = 'font:700 min(13vw,32vh) monospace;overflow-wrap:anywhere'
  const change = document.createElement('div')
  change.style.font = 'clamp(12px,4vw,10vh) system-ui'
  container.style.cssText = `
    box-sizing:border-box;min-height:100vh;display:grid;align-content:center;
    justify-items:center;color:#f5f3ff;background:linear-gradient(125deg,#302751,#17182e);
    border-radius:3vmin;padding:4vmin;gap:3vmin`
  container.append(title, version, change)

  let previous
  function show(reading) {
    if (reading?.state !== 'ok') {
      version.textContent = reading ? '⚠ Unavailable' : '… Loading'
      change.textContent = ''
      previous = undefined
      return
    }
    const current = String(reading.signal.value)
    version.textContent = current
    change.textContent =
      previous && previous !== current ? `Previous poll · ${previous}` : 'Published version'
    previous = current
  }
  show(data)
  onData(show)
}
