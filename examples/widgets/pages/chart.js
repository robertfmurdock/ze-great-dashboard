export function chart(days) {
  return days.map(({ date, count }) => `${date} ${'▮'.repeat(count)}`).join('\n')
}
