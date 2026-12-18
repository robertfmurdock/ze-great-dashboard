import { incidents } from './runtime.js'

console.log('chart evaluated')
export function plot(series) {
  if (series !== incidents) throw Error('Different runtime')
  return incidents.map((n) => '▮'.repeat(n)).join(' ')
}
