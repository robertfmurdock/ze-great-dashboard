import assert from 'node:assert/strict'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { test } from 'vitest'
import { canShareModule } from '../e2e/dashboard-modules.ts'

const pinned = {
  'content-type': 'application/javascript; charset=utf-8',
  'access-control-allow-origin': '*',
  'cache-control': 'public, max-age=31536000, immutable',
  vary: 'User-Agent',
}

for (const [name, headers, expected] of [
  ['shares the pinned module for the same user agent', pinned, true],
  [
    'leaves version ranges live',
    {
      ...pinned,
      'cache-control': 'public, max-age=600, stale-while-revalidate=86400, stale-if-error=86400',
    },
    false,
  ],
  [
    'keeps private modules isolated',
    { ...pinned, 'cache-control': 'private, max-age=31536000, immutable' },
    false,
  ],
  [
    'preserves origin restrictions',
    { ...pinned, 'access-control-allow-origin': 'https://one.example' },
    false,
  ],
  ['leaves cookie changes to the browser', { ...pinned, 'set-cookie': 'example=1' }, false],
  ['leaves other representations live', { ...pinned, vary: 'Origin' }, false],
  ['does not turn HTML errors into scripts', { ...pinned, 'content-type': 'text/html' }, false],
]) {
  test(
    name,
    mint({
      setup: () => headers,
      exercise: canShareModule,
      verify: (result) => assert.equal(result, expected),
    }),
  )
}
