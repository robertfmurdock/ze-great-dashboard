export function render({ container, config, data, onData }) {
  container.classList.add('release')
  container.innerHTML = `
    <style>
      body { margin: 0; background: #181932; color: #fafaff; font-family: system-ui, sans-serif }
      .release {
        display: flex; align-items: center; justify-content: space-evenly; min-height: 100vh;
        background:
          radial-gradient(ellipse at 16% 70%, #58449766, transparent 48%),
          radial-gradient(#a29ce329 1px, transparent 1px) 0 0 / 8vmin 8vmin,
          linear-gradient(115deg, #282550, #16172b);
      }
      svg { width: min(34vw, 92vh); flex-shrink: 0 }
      section { width: 54vw; overflow-wrap: anywhere }
      h2 { margin: 0; font-size: clamp(14px, min(5vw, 15vh), 72px); color: #d3ceff }
      output {
        display: block; font: 700 min(14vw, 39vh) / 1.15 ui-monospace, monospace;
        letter-spacing: -.045em; margin-block: 3vh;
      }
      output.long { font-size: min(7vw, 19vh); letter-spacing: 0 }
      p { margin: 0; color: #bcd6ff; font-size: max(12px, min(3.6vw, 12vh)); font-weight: 500 }
    </style>
    <svg aria-hidden="true" viewBox="0 0 200 200" fill="none">
      <path d="m20 151 80-42 80 42-80 42z" fill="#111224" opacity=".45"/>
      <g stroke="#cdc3ff" stroke-linejoin="round" stroke-width="1.5">
        <path d="M100 90 161 121 100 153 39 121Z" fill="#9081ed"/>
        <path d="M39 121 100 153V179L39 147Z" fill="#5651a4"/>
        <path d="M161 121 100 153V179L161 147Z" fill="#30296b"/>
        <path d="M100 57 161 88 100 120 39 88Z" fill="#b4adff"/>
        <path d="M39 88 100 120V142L39 110Z" fill="#7a70d9"/>
        <path d="M161 88 100 120V142L161 110Z" fill="#483e97"/>
        <path d="M100 19 161 50 100 82 39 50Z" fill="#ebe6ff"/>
        <path d="M39 50 100 82V108L39 76Z" fill="#a99cfa"/>
        <path d="M161 50 100 82V108L161 76Z" fill="#6659cc"/>
      </g>
      <path d="m65 37 16-8 61 31v16l-16 8V68z" fill="#77d6fa"/>
      <path d="M22 52V74M11 63H33M168 17V33M160 25H176M178 92V108M170 100H186" stroke="#a4eaff" stroke-width="3"/>
    </svg>
    <section>
      <h2></h2>
      <output></output>
      <p></p>
    </section>`
  container.querySelector('h2').textContent = config.product
  const version = container.querySelector('output')
  const comparison = container.querySelector('p')
  let previous

  function show(reading) {
    if (reading?.state !== 'ok') {
      version.className = 'long'
      version.textContent = reading ? '⚠ Unavailable' : '… Loading'
      comparison.textContent = ''
      previous = undefined
      return
    }
    const current = String(reading.signal.value)
    version.classList.toggle('long', current.length > 6)
    version.textContent = current
    if (previous === undefined) comparison.textContent = 'Published version'
    else if (previous === current) comparison.textContent = 'Same as last reading'
    else comparison.textContent = `Previous reading · ${previous}`
    previous = current
  }
  show(data)
  onData(show)
}
