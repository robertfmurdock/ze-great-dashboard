import { resolve } from 'node:path'
import { boardContractFor, prereleaseFlag, viewerPolicyReport } from '@ze-great-dashboard/shared'
import { deriveValidatedAllowlist } from './allowlist.ts'
import { loadBoardConfig } from './board-config.ts'

export { deriveValidatedAllowlist, loadBoardConfig }

export async function validateCommand(args: string[]) {
  const inspect = args.includes('--viewer-policy')
  const prerelease = prereleaseFlag.parse(process.env.ENABLE_PRERELEASE_FEATURES)
  if (inspect && !prerelease)
    throw new Error('--viewer-policy requires ENABLE_PRERELEASE_FEATURES=true')
  const index = args.indexOf('--board-config')
  const path = index >= 0 ? args[index + 1] : undefined
  if (!path) throw new Error('--board-config is required')
  const board = await loadBoardConfig(resolve(path), undefined, boardContractFor(prerelease))
  deriveValidatedAllowlist(board)
  return JSON.stringify(
    { valid: true, viewerPolicy: viewerPolicyReport(board.auth, inspect) },
    null,
    inspect ? 2 : undefined,
  )
}
