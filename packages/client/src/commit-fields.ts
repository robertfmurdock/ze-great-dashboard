import type { BuildTransfer } from '@ze-great-dashboard/shared/browser'

export function commitFields(selection: BuildTransfer) {
  if (selection === 'contributors-v1') return 'the head commit author and co-author names'
  const labels = {
    headSha: 'the full head commit SHA',
    author: 'the author name',
    coAuthors: 'co-author names',
  }
  return new Intl.ListFormat('en').format(selection.map((field) => labels[field]))
}
