export async function render({ container, data, request }) {
  const names = [data.author, ...(data.coAuthors ?? [])].filter(Boolean)
  const output = document.createElement('output')
  container.replaceChildren(output)
  container.style.cssText =
    'font: 600 1.1rem/1.4 system-ui; color: #f5f3ff; background: #181a2e; padding: .5em'
  output.textContent = names.join(', ') || 'Contributors unavailable'
  if (!data.headSha) return
  try {
    const reply = await request(JSON.stringify({ commit: data.headSha }))
    if (reply?.label) output.textContent = reply.label
  } catch {
    // Dashboard reports the failed request. Leave the verified names visible.
  }
}
