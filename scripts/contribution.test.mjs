import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, test } from 'vitest'

const bin = resolve('.dashboard-tools/node_modules/.bin')
const installed = existsSync(join(bin, 'digger')) || spawnSync('digger', ['--help']).status === 0

function pushFixture(scope, subjects) {
  const cwd = mkdtempSync(join(tmpdir(), 'dashboard-contribution-'))
  scope.defer('local Git repositories', () => rmSync(cwd, { recursive: true, force: true }))
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}` }
  for (const key of execFileSync('git', ['rev-parse', '--local-env-vars'], { encoding: 'utf8' })
    .trim()
    .split('\n')) {
    delete env[key]
  }
  const options = { cwd, env, encoding: 'utf8' }
  const git = (...args) => execFileSync('git', args, options).trim()
  git('init', '-q', '-b', 'main')
  git('init', '-q', '--bare', 'remote.git')
  git('config', 'core.hooksPath', resolve('.githooks'))
  mkdirSync(join(cwd, 'scripts'))
  for (const file of ['.digger', '.tagger', 'scripts/check-contribution.sh']) {
    copyFileSync(file, join(cwd, file))
  }

  const history = ['[minor] Released [DASH-1]', ...subjects]
  const input = history
    .map(
      (subject, index) =>
        `commit refs/heads/main\ncommitter Fixture <fixture@example.invalid> ${1700000000 + index} +0000\ndata ${Buffer.byteLength(subject)}\n${subject}\n\n`,
    )
    .join('')
  execFileSync('git', ['fast-import', '--quiet'], { ...options, input })
  git('tag', '1.2.3', git('rev-list', '--max-parents=0', 'HEAD'))
  return { options, git }
}

describe.skipIf(!installed && !process.env.CI)('pre-push contribution check', () => {
  for (const { name, subjects, diagnostic } of [
    {
      name: 'rejects a story without release intent',
      subjects: ['Change [DASH-5]'],
      diagnostic: /Missing semver/,
    },
    {
      name: 'a released story and an inline card link cannot attribute new work',
      subjects: ['[none] Link [DASH-5](card.md)'],
      diagnostic: /Missing story/,
    },
  ]) {
    test(
      name,
      mint({
        setup: ({ scope }) => pushFixture(scope, subjects),
        exercise: ({ options }) => spawnSync('git', ['push', 'remote.git', 'main'], options),
        verify: ({ status, stderr }) => {
          assert.notEqual(status, 0)
          assert.match(stderr, diagnostic)
        },
      }),
    )
  }

  test(
    'accepts release intent and story on separate commits',
    mint({
      setup: ({ scope }) => pushFixture(scope, ['[patch] Fix display', 'Explain the fix [DASH-5]']),
      exercise: ({ options }) => spawnSync('git', ['push', 'remote.git', 'main'], options),
      verify: ({ status, stderr }) => assert.equal(status, 0, stderr),
    }),
  )

  test(
    'rejects an unattributed branch even when the checked-out branch would pass',
    mint({
      setup: ({ scope }) => {
        const fixture = pushFixture(scope, ['[none] Notes', '[none] Clarify notes [no-story]'])
        fixture.git('branch', 'notes', 'HEAD^')
        return fixture
      },
      exercise: ({ options }) => spawnSync('git', ['push', 'remote.git', 'notes'], options),
      verify: ({ status, stderr }) => {
        assert.notEqual(status, 0)
        assert.match(stderr, /Missing story/)
      },
    }),
  )

  test(
    'checks the pushed branch even when HEAD lacks attribution',
    mint({
      setup: ({ scope }) => {
        const fixture = pushFixture(scope, ['[none] Notes', '[none] Clarify notes [no-story]'])
        fixture.git('branch', 'notes')
        fixture.git('update-ref', 'refs/heads/main', 'HEAD^')
        return fixture
      },
      exercise: ({ options }) => spawnSync('git', ['push', 'remote.git', 'notes'], options),
      verify: ({ status, stderr }) => assert.equal(status, 0, stderr),
    }),
  )
})
