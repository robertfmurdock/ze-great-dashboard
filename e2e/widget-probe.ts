import type { Page } from '@playwright/test'

export const marker = 'evaluated probe'

export function probeModule(render: string) {
  return `console.log("${marker}"); export function render({container}) { ${render} }`
}

export function observeEvaluation(page: Page) {
  const evaluations: string[] = []
  page.on('console', (message) => {
    if (message.text() === marker) evaluations.push(message.text())
  })
  return evaluations
}
