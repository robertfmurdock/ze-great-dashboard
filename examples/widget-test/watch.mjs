export function render({ container, config, watch }) {
  const output = document.createElement('output')
  container.replaceChildren(output)
  if (!watch) {
    output.textContent = 'Shared reads unavailable'
    return
  }
  output.textContent = 'Waiting for queue'
  const body = JSON.stringify({ queue: config.resource })
  return watch(body, ({ state, result }) => {
    output.textContent =
      state === 'received' && Number.isSafeInteger(result?.count)
        ? `${result.count} open`
        : 'Queue unavailable'
  })
}
