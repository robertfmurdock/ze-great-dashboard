#!/usr/bin/env node
import { boardContractFor, prereleaseFlag, viewerApproval } from '@ze-great-dashboard/shared'
import { assembleRelease, validateBoardConfig } from './index.ts'

const args = process.argv.slice(2)
const command = args[0]
const option = (name: string, fallback?: string) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : fallback
}

try {
  const prerelease = prereleaseFlag.parse(process.env.ENABLE_PRERELEASE_FEATURES)
  const boardConfig = option('--board-config')
  if (!boardConfig) throw new Error('--board-config is required')
  if (command === 'validate') {
    const inspect = args.includes('--viewer-policy')
    if (inspect && !prerelease)
      throw new Error('--viewer-policy requires ENABLE_PRERELEASE_FEATURES=true')
    const board = await validateBoardConfig(boardConfig, boardContractFor(prerelease))
    console.log(
      JSON.stringify(
        {
          valid: true,
          boardSha256: board.sha256,
          ...(inspect && { viewerPolicy: viewerApproval(board.config.auth) }),
        },
        null,
        inspect ? 2 : undefined,
      ),
    )
  } else if (command === 'package') {
    const version = option('--version', process.env.DASHBOARD_VERSION ?? '0.0.0-dev') ?? '0.0.0-dev'
    const outputDir = option('--output', 'dashboard-release') ?? 'dashboard-release'
    const result = await assembleRelease({
      prerelease,
      boardConfigPath: boardConfig,
      outputDir,
      version,
    })
    console.log(JSON.stringify(result.metadata))
  } else {
    throw new Error(
      'Usage: ze-great-dashboard validate [--viewer-policy]|package --board-config <path>',
    )
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
