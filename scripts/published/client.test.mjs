import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import Ajv from 'ajv/dist/2020.js'
import { describe, test } from 'vitest'
import { parse } from 'yaml'
import { validateBoardConfig } from '../../packages/core/dist/index.js'
import {
  boardContractFor,
  prereleaseBoards,
  readBoardSchemaModeline,
} from '../../packages/shared/dist/index.js'
import { releaseFixture, root, version } from './fixtures.mjs'

describe('Client tarball', () => {
  test(
    'ships the staged entry point and widget examples',
    mint({
      setup: releaseFixture,
      exercise: ({ extracted }) => readdir(extracted),
      verify: async (entries, { extracted: contents, staged: stagingRoot }) => {
        assert.equal(
          await readFile(join(contents, 'client/index.html'), 'utf8'),
          await readFile(join(stagingRoot, 'client/client/index.html'), 'utf8'),
        )
        assert.deepEqual(entries.sort(), [
          'LICENSE',
          'README.md',
          'client',
          'package.json',
          'widgets',
        ])
        const widgets = join(contents, 'widgets')
        assert.deepEqual((await readdir(widgets)).sort(), [
          'contributors.mjs',
          'contributors.txt',
          'contributors.yaml',
          'release.mjs',
          'release.txt',
          'release.yaml',
          'weather-grants.json',
          'weather.html',
          'weather.txt',
          'weather.yaml',
        ])
      },
    }),
  )
  test(
    'weather display needs only its URL and an administrator policy link',
    mint({
      setup: () => join(releaseFixture().extracted, 'widgets'),
      exercise: (directory) =>
        validateBoardConfig(join(directory, 'weather.yaml'), prereleaseBoards),
      verify: async ({ config }, directory) => {
        const page = config.boards.lobby.panels[0].page
        const url = 'https://weather.example.org/weather.html'
        assert.deepEqual(page, { url })
        assert.deepEqual(
          JSON.parse(await readFile(join(directory, 'weather-grants.json'), 'utf8')),
          [{ display_only: true, url, policy_url: 'https://weather.example.org/weather.txt' }],
        )
        for (const file of ['weather.html', 'weather.txt'])
          assert.deepEqual(
            await readFile(join(directory, file)),
            await readFile(join(root, 'examples/widgets/pages', file)),
          )
      },
    }),
  )
  for (const [name, source, grant] of [
    ['release', 'remote', (config) => config.boards.releases.panels[0].widget],
    [
      'contributors',
      'contributors',
      (config) => config.boards.builds.panels[0].contributors_widget,
    ],
  ]) {
    test(
      `${name} example pins the packaged module and policy to this client version`,
      mint({
        setup: async () => {
          const widgets = join(releaseFixture().extracted, 'widgets')
          const board = join(root, 'boards', `${source}.yaml`)
          const { config } = await validateBoardConfig(board, prereleaseBoards)
          const widget = grant(config)
          const cdn = `https://cdn.jsdelivr.net/npm/@continuous-excellence/ze-great-dashboard-client@${version}/widgets`
          widget.url = `${cdn}/${name}.mjs`
          widget.security_policy.url = `${cdn}/${name}.txt`
          return { widgets, path: join(widgets, `${name}.yaml`), template: config }
        },
        exercise: ({ path }) => validateBoardConfig(path, prereleaseBoards),
        verify: async ({ config }, { path, template, widgets }) => {
          assert.deepEqual(config, template)
          const widget = grant(config)
          for (const [artifact, file] of [
            [widget, `${name}.mjs`],
            [widget.security_policy, `${name}.txt`],
          ]) {
            const bytes = await readFile(join(widgets, file))
            assert.deepEqual(bytes, await readFile(join(root, 'examples/widgets', file)))
            assert.equal(
              artifact.integrity,
              `sha256-${createHash('sha256').update(bytes).digest('base64')}`,
            )
          }
          assert.equal(
            readBoardSchemaModeline(await readFile(path, 'utf8')),
            `https://public-assets.zegreatrob.com/dashboard/${version}/board-config.prerelease.schema.json`,
          )
        },
      }),
    )
    test(
      `${name} example requires prerelease opt-in`,
      mint({
        setup: () => join(releaseFixture().extracted, 'widgets', `${name}.yaml`),
        exercise: async (path) => {
          try {
            await validateBoardConfig(path)
          } catch (error) {
            return error
          }
          throw Error('Accepted the widget without prerelease opt-in')
        },
        verify: (error) => assert.match(error.message, /ENABLE_PRERELEASE_FEATURES=true/),
      }),
    )
  }
})

describe('Packaged editor schemas', () => {
  for (const [file, prerelease] of [
    ['board-config.schema.json', false],
    ['board-config.prerelease.schema.json', true],
  ]) {
    test(
      `${file} matches its contract and admits only enabled examples`,
      mint({
        setup: async () => {
          const contents = releaseFixture().extracted
          return {
            path: join(contents, 'client', file),
            ajv: new Ajv({ strict: false, validateFormats: false }),
            builtin: parse(await readFile(join(root, 'boards/example.yaml'), 'utf8')),
            page: parse(await readFile(join(root, 'boards/publisher-page.yaml'), 'utf8')),
            widgets: await Promise.all(
              ['release.yaml', 'contributors.yaml', 'weather.yaml'].map(async (name) =>
                parse(await readFile(join(contents, 'widgets', name), 'utf8')),
              ),
            ),
          }
        },
        exercise: ({ path }) => readFile(path, 'utf8'),
        verify: (bytes, { ajv, builtin, widgets, page }) => {
          assert.equal(bytes, boardContractFor(prerelease).serialize())
          const validate = ajv.compile(JSON.parse(bytes))
          assert.equal(validate(builtin), true, JSON.stringify(validate.errors))
          for (const widget of [...widgets, page])
            assert.equal(validate(widget), prerelease, JSON.stringify(validate.errors))
        },
      }),
    )
  }
})
