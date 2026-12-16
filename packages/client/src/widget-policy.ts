import { type Panel, widgetIntegritySchema } from '@ze-great-dashboard/shared/browser'

type Policy = NonNullable<Panel['widget']>['security_policy']
const limit = 64 * 1024

export async function readPolicy(policy: Policy, signal: AbortSignal) {
  if (!policy) return 'missingPolicy'
  const response = await fetch(policy.url, {
    signal,
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    mode: 'cors',
  })
  if (!response.ok || !response.body) return 'policyDownload'
  const reader = response.body.getReader()
  const bytes = new Uint8Array(limit)
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (size + value.length > limit) return 'policySize'
    bytes.set(value, size)
    size += value.length
  }
  const content = bytes.subarray(0, size)
  // HTTP dashboards lack SubtleCrypto. Check the bounded bytes with browser SRI.
  if (!widgetIntegritySchema.safeParse(policy.integrity).success) return 'policyIntegrity'
  const source = URL.createObjectURL(new Blob([content]))
  try {
    const request = new Request(source, { integrity: policy.integrity, signal })
    if (request.integrity !== policy.integrity) return 'policyIntegrity'
    await fetch(request)
  } catch {
    return 'policyIntegrity'
  } finally {
    URL.revokeObjectURL(source)
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content)
    return text.trim() ? { text } : 'policyText'
  } catch {
    return 'policyText'
  }
}
