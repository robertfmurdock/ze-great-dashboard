export function render({ container, data, onData }) {
  const style = document.createElement('style')
  style.textContent = `
    body { margin:0; background:#1c1c2c; color:#faf9ff }
    main {
      display:flex; align-items:center; justify-content:safe center; height:100vh;
      overflow:auto; white-space:nowrap; font:700 46vh/1 system-ui;
      background:radial-gradient(ellipse at center, #323151, transparent 78%);
    }
    section { flex:none; display:flex; align-items:center; gap:8vh; padding:0 9vh }
    section + section { border-left:1px solid #555476 }
    b { width:78vh; color:#cabaff }
    section + section b { color:#aac9ec }
    svg { display:block; width:100% }
    small { display:block; font:600 30vh/1.15 system-ui; color:#cecde5 }
    @media (prefers-reduced-motion:no-preference) {
      b { animation:wave .4s ease-out }
      @keyframes wave { 50% { transform:rotate(12deg) } }
    }
  `
  document.head.append(style)
  function badge(role, name) {
    const item = document.createElement('section')
    item.setAttribute('role', 'img')
    item.setAttribute('aria-label', `${role} ${name}`)
    const face = document.createElement('b')
    face.innerHTML = `
      <svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor">
        <path d="M15 8V4h2v4z"/>
        <circle cx="16" cy="4" r="3"/>
        <rect x="1" y="8" width="30" height="22" rx="9"/>
        <g fill="#201c39">
          <ellipse cx="10" cy="17" rx="2.5" ry="3.5"/>
          <ellipse cx="22" cy="17" rx="2.5" ry="3.5"/>
          <path d="M12 22q4 2 8 0q-4 9-8 0"/>
        </g>
      </svg>`
    const credit = document.createElement('div')
    const label = document.createElement('small')
    label.textContent = role
    credit.append(label, ` ${name}`)
    item.append(face, credit)
    return item
  }
  let displayed
  function show({ author, coAuthors }) {
    const names = JSON.stringify([author, ...coAuthors])
    if (names === displayed) return
    displayed = names
    container.scrollLeft = 0
    container.replaceChildren(
      badge('Author', author),
      ...coAuthors.map((name) => badge('Co-author', name)),
    )
  }
  show(data)
  onData(show)
}
