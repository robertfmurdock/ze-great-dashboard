#!/usr/bin/env node
import { validateCommand } from '@ze-great-dashboard/server/internal/configuration'

try {
  const args = process.argv.slice(2)
  if (args[0] !== 'validate')
    throw new Error(
      'Usage: ze-great-dashboard-tools validate --board-config <path> [--viewer-policy]',
    )
  console.log(await validateCommand(args))
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
