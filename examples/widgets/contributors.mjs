export function render({ container, data, onData }) {
  const style = document.createElement('style')
  style.textContent = `
    main { display:flex; align-items:center; gap:.5em; height:100vh; overflow:auto;
           font: 500 clamp(12px, 34vh, 32px) system-ui; white-space:nowrap }
    span { background:#303347; color:#fff; border-radius:1em; padding:0 .5em }
    b { display:inline-block; color:#dedafa }
    @media (prefers-reduced-motion:no-preference) {
      b { animation:wave .5s ease-out }
      @keyframes wave { 50% { transform: rotate(22deg) } }
    }
  `
  document.head.append(style)
  function badge(role, name, shape) {
    const item = document.createElement('span')
    item.setAttribute('role', 'img')
    item.setAttribute('aria-label', `${role} ${name}`)
    const face = document.createElement('b')
    face.textContent = shape
    item.append(face, ` ${role} ${name}`)
    return item
  }
  let displayed
  function show({ author, coAuthors }) {
    const names = JSON.stringify([author, ...coAuthors])
    if (names === displayed) return
    displayed = names
    container.replaceChildren(
      badge('Author', author, '◕‿◕'),
      ...coAuthors.map((name) => badge('Co-author', name, '◔ᴗ◔')),
    )
  }
  show(data)
  onData(show)
}
