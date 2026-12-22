import type { Page } from '@playwright/test'

export const marker = 'evaluated probe'

export function probeModule(render: string) {
  return `console.log("${marker}"); export function render({container}) { ${render} }`
}

export function observeEvaluation(page: Page, signal = marker) {
  const evaluations: string[] = []
  page.on('console', (message) => {
    if (message.text() === signal) evaluations.push(message.text())
  })
  return evaluations
}

export async function observeScriptRefusals(page: Page) {
  const blocked: string[] = []
  await page.addInitScript(() => {
    if (location.pathname !== '/widget/v2') return
    document.addEventListener('securitypolicyviolation', (event) => {
      if (event.effectiveDirective === 'script-src-elem')
        console.debug(`blocked-script:${event.blockedURI}`)
    })
  })
  page.on('console', (message) => {
    if (message.text().startsWith('blocked-script:'))
      blocked.push(message.text().slice('blocked-script:'.length))
  })
  return blocked
}
