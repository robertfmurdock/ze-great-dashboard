export function render({ container, data, onData }) {
  const style = document.createElement('style')
  style.textContent = `
    body { margin:0; background:#202039; color:#faf9ff }
    main { display:flex; align-items:center; gap:4vw; box-sizing:border-box;
      height:100vh; padding:0 4vw; font:600 min(45vh,6vw)/1.2 system-ui }
    span { white-space:nowrap }
    div { flex:1; height:23vh; border-radius:1em; background:#4d4d70; overflow:hidden }
    b { display:block; height:100%; background:#cabaff }
  `
  document.head.append(style)
  const label = document.createElement('span')
  const track = document.createElement('div')
  track.setAttribute('aria-hidden', 'true')
  const fill = document.createElement('b')
  track.append(fill)
  container.append(label, track)

  function show({ completed, total }) {
    label.textContent = `${completed} of ${total} checks finished`
    fill.style.width = `${(100 * completed) / total}%`
  }
  show(data)
  onData(show)
}
