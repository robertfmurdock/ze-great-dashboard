export function render({ container, config, data, request, watch }) {
  document.body.style.cssText = 'margin:0; background:#181a2e'
  container.style.cssText = `
    display:grid; place-content:center; min-height:100vh; gap:.4em;
    text-align:center; color:#f5f3ff; font:600 clamp(14px,7vmin,40px)/1.3 system-ui`
  const credit = document.createElement('strong')
  credit.textContent = [data.author, ...data.coAuthors].join(', ')
  const lookup = document.createElement('output')
  const portraits = document.createElement('div')
  const style = document.createElement('style')
  style.textContent = `
    img {height:1.8em; margin:0 .2em}
    @media (max-height: 80px) {
      strong, output, img[alt="Overlay"] { display: none }
      img { width:30px; height:30px; vertical-align:middle }
    }`
  document.head.append(style)
  container.replaceChildren(credit, lookup, portraits)
  request(JSON.stringify({ commit: data.headSha })).then(
    ({ label }) => {
      lookup.textContent = label
    },
    () => {
      lookup.textContent = 'Reported credits'
    },
  )
  return watch(JSON.stringify({ roster: config.resource }), async ({ result }) => {
    const images = await Promise.all(result.artwork.map(decode))
    portraits.replaceChildren(...images.filter(Boolean))
    if (!portraits.childElementCount) portraits.textContent = 'Artwork unavailable'
  })
}

async function decode({ url, label }) {
  const image = new Image()
  image.alt = label
  image.src = url
  try {
    await image.decode()
    return image
  } catch {
    return null
  }
}
