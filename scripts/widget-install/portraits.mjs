export function render({ container, config, data, request, watch }) {
  document.body.style.cssText = 'margin:0; background:#181a2e'
  container.style.cssText = `
    display:grid; place-content:center; min-height:100vh; gap:.4em;
    text-align:center; color:#f5f3ff; font:600 clamp(14px,7vmin,40px)/1.3 system-ui`
  const credit = document.createElement('strong')
  credit.textContent = [data.author, ...data.coAuthors].join(', ')
  const lookup = document.createElement('output')
  const portraits = document.createElement('div')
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
  image.style.cssText = 'height:1.8em; margin:0 .2em'
  image.src = url
  try {
    await image.decode()
    return image
  } catch {
    return null
  }
}
