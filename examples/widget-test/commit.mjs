export function render({ container, data, request, watch, config }) {
  const names = [data.author, ...(data.coAuthors ?? [])].filter(Boolean)
  const output = document.createElement('output')
  container.replaceChildren(output)
  document.body.style.cssText = 'margin:0; background:#181a2e'
  container.style.cssText = `
    display:grid; align-content:center; gap:.4em; min-height:100vh;
    text-align:center; overflow-wrap:anywhere; color:#f5f3ff;
    font:600 clamp(14px, 7vmin, 40px)/1.3 system-ui`
  output.textContent = names.join(', ') || 'Contributors unavailable'
  if (data.headSha) void lookup(data.headSha, request, output)
  if (!watch) return
  const roster = document.createElement('p')
  roster.style.cssText = 'margin:0; color:#aba1ec; font-size:.8em'
  roster.textContent = 'Waiting for roster'
  container.append(roster)
  return watch(JSON.stringify({ roster: config.resource }), ({ state, result }) => {
    roster.textContent =
      state === 'received' && Array.isArray(result?.members)
        ? `On team · ${result.members.join(', ')}`
        : 'Roster unavailable'
  })
}

async function lookup(commit, request, output) {
  try {
    const reply = await request(JSON.stringify({ commit }))
    if (reply?.label) output.textContent = reply.label
  } catch {
    // Dashboard reports the failed request. Leave the verified names visible.
  }
}
