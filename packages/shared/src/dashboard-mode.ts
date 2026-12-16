export const supportedMode = {
  name: 'supported',
  clientEnv: {},
  widgets: 'disabled',
  schemaFile: 'board-config.schema.json',
  schemaTitle: 'Ze Great Dashboard board configuration',
} as const

export const prereleaseMode = {
  name: 'prerelease',
  clientEnv: { prerelease: true },
  widgets: 'enabled',
  schemaFile: 'board-config.prerelease.schema.json',
  schemaTitle: 'Ze Great Dashboard prerelease board configuration',
} as const

export type DashboardMode = typeof supportedMode | typeof prereleaseMode

export function dashboardMode(prerelease?: boolean): DashboardMode {
  return prerelease === true ? prereleaseMode : supportedMode
}
