export async function render({ container, data, config, request }) {
  const names = [data.author, ...data.coAuthors]
  const style = document.createElement('style')
  style.textContent = `
    body { margin:0; color:#f5f3ff; background:#181a2e; color-scheme:dark }
    main { font:600 clamp(1rem,3.2vw,2rem)/1.3 system-ui; padding:.55em }
    header,ol,li { display:flex; align-items:center; gap:.55em }
    header { justify-content:space-between; font-size:.8em; color:#d4ceef }
    button { font:inherit; padding:.25em .6em; border-radius:.55em; border:1px solid #aba1ec; color:inherit; background:#262747 }
    ol { padding:0; list-style:none; margin:.6em 0 0; overflow:auto }
    li { flex:none; background:linear-gradient(125deg,#353659,#242747); padding:.35em .75em; border-radius:2em }
    b { font-size:1.55em; color:#e7e2ff }
    small { display:block; font-size:.68em; color:#cac4f0 }
  `
  const header = document.createElement('header')
  const status = document.createElement('output')
  const refresh = document.createElement('button')
  refresh.textContent = 'Refresh artwork'
  header.append(status, refresh)
  const credits = document.createElement('ol')
  const icons = names.map((name, index) => {
    const credit = document.createElement('li')
    const icon = document.createElement('b')
    icon.setAttribute('aria-hidden', 'true')
    const person = document.createElement('span')
    const role = document.createElement('small')
    role.textContent = index === 0 ? 'Author' : 'Co-author'
    person.append(role, name)
    credit.append(icon, person)
    credits.append(credit)
    return icon
  })
  container.replaceChildren(style, header, credits)
  async function load() {
    refresh.disabled = true
    status.textContent = 'Loading artwork…'
    try {
      const { badges, error } = await request(JSON.stringify({ theme: config.resource, names }))
      if (error) {
        status.textContent = `⚠ ${error}`
        return
      }
      if (
        !Array.isArray(badges) ||
        badges.length !== names.length ||
        !badges.every((badge) => typeof badge === 'string')
      ) {
        status.textContent = '⚠ Incomplete artwork'
        return
      }
      icons.forEach((icon, index) => {
        icon.textContent = badges[index]
      })
      status.textContent = 'Head commit crew'
    } catch {
      status.textContent = '⚠ Artwork unavailable'
    } finally {
      refresh.disabled = false
    }
  }
  refresh.onclick = load
  await load()
}
