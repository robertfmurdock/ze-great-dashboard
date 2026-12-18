export async function render({ container, config, request }) {
  const style = document.createElement('style')
  style.textContent = `
 html {color-scheme:dark; background:#1b1c1a}
 main {font: clamp(1rem,3.2vw,2rem)/1.4 system-ui,sans-serif; color:#f3f6fb; padding:.5em}
 label {display:flex;flex-wrap:wrap;align-items:center;gap:.5em}
 select {font:inherit;padding:.2em .5em;border:1px solid #858984;border-radius:.35em;background:#30332f;color:inherit}
 output {display:block;font-weight:600;margin-top:.5em;overflow-wrap:anywhere}
 `
  const label = document.createElement('label')
  label.textContent = 'Severity'
  const filter = document.createElement('select')
  for (const [value, title] of [
    ['all', 'All'],
    ['critical', 'Critical'],
    ['warning', 'Warning'],
  ]) {
    filter.add(new Option(title, value))
  }
  label.append(filter)
  const output = document.createElement('output')
  container.replaceChildren(style, label, output)
  async function load() {
    filter.disabled = true
    output.textContent = '… Loading incidents'
    try {
      const query =
        'query Incidents($service: String!, $severity: String!) { incidents(service: $service, severity: $severity) { title } }'
      const response = await request(
        JSON.stringify({ query, variables: { service: config.resource, severity: filter.value } }),
      )
      if (response.errors?.length) {
        output.textContent = `⚠ ${response.errors[0].message}`
        return
      }
      const rows = response.data.incidents
      output.textContent = rows.length
        ? rows.map((row) => row.title).join(' · ')
        : 'No matching incidents'
    } catch {
      output.textContent = '⚠ Incidents unavailable'
    } finally {
      filter.disabled = false
    }
  }
  filter.onchange = load
  await load()
}
