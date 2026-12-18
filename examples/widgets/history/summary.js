import { snapshot } from 'runtime'

export async function summary({ container, request, config, importModule }, label) {
  const style = document.createElement('style')
  style.textContent = `
  html{color-scheme:dark;background:#1b1c1a}
  main{color:#f3f6fb;font:clamp(16px,min(4vw,12vh),26px)/1.4 system-ui;padding:.5em}
  button{font:inherit;margin:.25em .5em;padding:.15em .55em;border-radius:.35em;background:#30332f;color:inherit;border:1px solid #858984}
  ol{list-style:none;margin:0;padding:0;font-variant-numeric:tabular-nums}
  li span{display:inline-block;height:.7em;background:#93baff}
  `
  const heading = document.createElement('strong')
  container.replaceChildren(style, heading)
  try {
    const query =
      'query History($service: String!) { incidentDays(service: $service) { date count } }'
    const result = await request(JSON.stringify({ query, variables: { service: config.resource } }))
    const days = result.data.incidentDays
    if (
      result.errors?.length ||
      !Array.isArray(days) ||
      !days.length ||
      !days.every(
        (day) =>
          typeof day.date === 'string' &&
          day.date.trim() &&
          Number.isSafeInteger(day.count) &&
          day.count >= 0,
      )
    )
      throw Error()
    snapshot.days = days
    const latest = days.at(-1)
    heading.textContent = `${label} · ${latest.date} · ${latest.count} incidents`
  } catch {
    heading.textContent = '⚠ Incidents unavailable'
    return
  }
  const button = document.createElement('button')
  const detail = document.createElement('div')
  detail.hidden = true
  button.textContent = 'Open chart'
  button.onclick = async () => {
    detail.hidden = !detail.hidden
    button.textContent = detail.hidden ? 'Open chart' : 'Close chart'
    if (detail.hidden) return
    detail.textContent = 'Loading chart…'
    try {
      const { chart } = await importModule('chart')
      detail.replaceChildren(chart(snapshot))
    } catch {
      detail.textContent = '⚠ Chart unavailable'
    }
  }
  container.append(button, detail)
}
