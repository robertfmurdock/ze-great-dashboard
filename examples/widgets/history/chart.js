import { snapshot } from './runtime.js'

export function chart(summary) {
  if (summary !== snapshot) throw Error('Different incident snapshot')
  const list = document.createElement('ol')
  list.setAttribute('aria-label', 'Incidents by day')
  const peak = Math.max(...snapshot.days.map((day) => day.count), 1)
  for (const { date, count } of snapshot.days) {
    const row = document.createElement('li')
    const bar = document.createElement('span')
    bar.style.width = `${(40 * count) / peak}%`
    row.append(date, ' ', bar, ' ', String(count))
    list.append(row)
  }
  return list
}
