import { prereleaseMode, supportedMode } from './dashboard-mode.ts'

const MODEL_LINE = /^# yaml-language-server:\s*\$schema=(\S+)\s*$/
const schemaPaths = [supportedMode, prereleaseMode].map((mode) => `/${mode.schemaFile}`)
const acceptedPaths = schemaPaths.join(' or ')
export const modelineGuidance = `Add a first-line yaml-language-server schema modeline ending in ${acceptedPaths}.`

export function staleModelineHint(authored: string, expected?: string) {
  return expected && authored !== expected ? `\nStale schema modeline: expected ${expected}` : ''
}

export function readBoardSchemaModeline(source: string, expectedSchemaUrl?: string): string {
  const line = source.split(/\r?\n/)[0]
  if (!line?.includes('yaml-language-server'))
    throw new Error(
      `Board configuration must include a schema modeline. Add this as the first line:\n# yaml-language-server: $schema=${expectedSchemaUrl ?? `https://<asset-host>/dashboard/<release-version>/${supportedMode.schemaFile}`}`,
    )
  const match = MODEL_LINE.exec(line)
  if (!match?.[1]) {
    throw new Error(
      `Malformed board schema modeline; expected "# yaml-language-server: $schema=<URL>/${supportedMode.schemaFile}"`,
    )
  }
  let url: URL
  try {
    url = new URL(match[1])
  } catch {
    throw new Error(`Malformed board schema modeline; schema URL is not a valid URL: ${match[1]}`)
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !schemaPaths.some((path) => url.pathname.endsWith(path))
  ) {
    throw new Error(
      `Malformed board schema modeline; URL must end in ${acceptedPaths}: ${match[1]}`,
    )
  }
  return match[1]
}

export function boardSchemaModeline(url: string): string {
  return `# yaml-language-server: $schema=${url}`
}
