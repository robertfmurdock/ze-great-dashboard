// @vitest-environment node
import { createHash } from 'node:crypto'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { assert, describe, expect, it } from 'vitest'
import { readPolicy } from '../src/widget-policy.ts'
import { failures } from '../src/widget-session.ts'

function pinned(bytes: Buffer) {
  return {
    url: `data:application/octet-stream;base64,${bytes.toString('base64')}`,
    integrity: `sha256-${createHash('sha256').update(bytes).digest('base64')}`,
  }
}

describe('pinned widget policy text', () => {
  const atLimit = 'é'.repeat(32768)
  it(
    'reads exactly 64 KiB',
    mint({
      setup: () => pinned(Buffer.from(atLimit)),
      exercise: (policy) => readPolicy(policy, new AbortController().signal),
      verify: (result) => expect(result).toEqual({ text: atLimit }),
    }),
  )
  for (const [name, body, warning] of [
    ['one byte over 64 KiB', () => Buffer.from(`${atLimit}x`), 'Widget policy exceeds 64 KiB'],
    ['blank text', () => Buffer.from('   '), 'Widget policy must be nonempty UTF-8 text'],
    ['invalid UTF-8', () => Buffer.from([255]), 'Widget policy must be nonempty UTF-8 text'],
  ] as const)
    it(
      `rejects ${name}`,
      mint({
        setup: () => pinned(body()),
        exercise: (policy) => readPolicy(policy, new AbortController().signal),
        verify: (result) => {
          assert(typeof result === 'string', 'Accepted invalid policy')
          expect(failures[result]).toBe(warning)
        },
      }),
    )
})
