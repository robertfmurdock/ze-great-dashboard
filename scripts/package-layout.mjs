export const packageLayout = [
  {
    id: 'client',
    directory: 'packages/client',
    publishFiles: [
      { source: 'dist', destination: 'client' },
      { source: '../../boards/weather.yaml', destination: 'widgets/weather.yaml' },
      ...['weather.html', 'weather.txt', 'weather-grants.json'].map((file) => ({
        source: `../../examples/widgets/pages/${file}`,
        destination: `widgets/${file}`,
      })),
      {
        source: '../../examples/widgets/contributors.txt',
        destination: 'widgets/contributors.txt',
      },
      {
        source: '../../examples/widgets/contributors.mjs',
        destination: 'widgets/contributors.mjs',
      },
      { source: '../../examples/widgets/release.txt', destination: 'widgets/release.txt' },
      { source: '../../examples/widgets/release.mjs', destination: 'widgets/release.mjs' },
    ],
  },
  {
    id: 'aws',
    directory: 'packages/aws',
    publishFiles: ['dist', 'bootstrap', 'template.yml', 'template-ecs.yml'],
  },
  {
    id: 'tools',
    directory: 'packages/tools',
    publishFiles: [
      'dist/cli.mjs',
      { source: '../server/dist/testing', destination: 'testing' },
      ...[
        'dashboard.mjs',
        'queue.mjs',
        'queue.spec.mjs',
        'watch.mjs',
        'fixture.mjs',
        'build.mjs',
        'build.spec.mjs',
        'commit.mjs',
      ].map((file) => ({
        source: `../../examples/widget-test/${file}`,
        destination: `testing/${file}`,
      })),
      ...['check-progress.mjs', 'contributors.mjs', 'crew-art.mjs'].map((file) => ({
        source: `../../examples/widgets/${file}`,
        destination: `testing/${file}`,
      })),
    ],
  },
]

export const internalPackageLayout = [
  { id: 'shared', directory: 'packages/shared' },
  { id: 'core', directory: 'packages/core' },
  { id: 'aws', directory: 'packages/aws' },
]
