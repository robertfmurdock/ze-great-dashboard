// A moving marker is decorative. The reading never depends on animation.
export function render({ container, request, onMotionPaused }) {
  const style = document.createElement('style')
  style.textContent = `
    html { background:#192438; color:white; font:clamp(1rem, 4vw, 2rem)/1.35 system-ui }
    main { padding:.25em }
    button { font:inherit }
    div { width:fit-content; color:#addcff }
  `
  const output = document.createElement('output')
  output.textContent = 'Loading…'
  const marker = document.createElement('div')
  marker.textContent = '◆'
  marker.setAttribute('aria-hidden', 'true')
  container.append(style, output, marker)

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = false
  let position = 0
  let frame
  function advance() {
    position = (position + 1) % 100
    marker.style.transform = `translateX(${position}px)`
    frame = requestAnimationFrame(advance)
  }
  function update() {
    cancelAnimationFrame(frame)
    if (!paused && !reduced.matches) frame = requestAnimationFrame(advance)
  }
  reduced.onchange = update
  if (onMotionPaused) {
    onMotionPaused((value) => {
      paused = value
      update()
    })
  } else {
    const button = document.createElement('button')
    button.textContent = 'Pause motion'
    button.setAttribute('aria-pressed', 'false')
    button.onclick = () => {
      paused = !paused
      button.setAttribute('aria-pressed', String(paused))
      update()
    }
    container.append(button)
    update()
  }
  request('{}')
    .then((reading) => {
      if (!Number.isSafeInteger(reading?.count) || reading.count < 0) throw Error()
      output.textContent = `Incidents: ${reading.count}`
    })
    .catch(() => {
      output.textContent = '⚠ Reading unavailable'
    })
}
