import { createHash } from 'node:crypto'
import {
  type Auth,
  type Authorization,
  authorizationForAuth,
  type BoardConfig,
  credentialEnvironmentNames,
} from './board-config.ts'

function members(values: string[]) {
  return [...new Set(values)].sort()
}

function canonicalRule(rule: Authorization): Authorization {
  switch (rule.mode) {
    case 'authenticated':
      return { mode: rule.mode }
    case 'subjects':
      return { mode: rule.mode, subjects: members(rule.subjects) }
    case 'claim':
      return { mode: rule.mode, claim: rule.claim, values: members(rule.values), match: rule.match }
  }
}

// Keep v1 field order stable. Only inputs used by the proxy verifier belong here.
export function viewerPolicy(auth: Auth) {
  return {
    issuer: auth.issuer.replace(/\/$/, ''),
    audience: auth.audience,
    authorization: canonicalRule(authorizationForAuth(auth)),
  }
}

export function viewerApproval(auth: Auth | undefined) {
  if (!auth) return { policy: { mode: 'public' }, approval: 'public' }
  const policy = viewerPolicy(auth)
  const digest = createHash('sha256').update(JSON.stringify(policy)).digest('hex')
  return { policy, approval: `v1:sha256:${digest}` }
}

export function viewerPolicyReport(auth: Auth | undefined, inspect: boolean) {
  const review = viewerApproval(auth)
  return inspect ? review : { approval: review.approval }
}

export function viewerApprovalError(input: {
  prerelease?: boolean
  approval?: string
  board: BoardConfig
  secretReference?: string
  widgetGrants?: string
}) {
  if (!input.prerelease) {
    if (input.approval !== undefined)
      return 'APPROVED_VIEWER_POLICY requires ENABLE_PRERELEASE_FEATURES=true'
    return
  }
  // Local Entra files are outside the AWS credential map.
  const protectedSource = Object.values(input.board.sources).some(
    (source) => source.entra_token_file_env || credentialEnvironmentNames(source).length > 0,
  )
  if (!protectedSource && !input.secretReference && input.widgetGrants === undefined) return
  if (input.approval !== viewerApproval(input.board.auth).approval)
    return 'Missing or mismatched APPROVED_VIEWER_POLICY. Restore the approved board or review validate --viewer-policy, update the approval and restart.'
}
