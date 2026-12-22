import assert from 'node:assert/strict'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { test } from 'vitest'
import { fitPair } from './rex-review.mjs'

test(
  'the two screenshots share a scale even when only one fills its side',
  mint({
    setup: () => ({
      images: [
        { width: 800, height: 600 },
        { width: 400, height: 150 },
      ],
      slot: { columns: 40, rows: 30, cellWidth: 10, cellHeight: 15 },
    }),
    exercise: ({ images, slot }) => fitPair(images, slot),
    verify: ([before, after]) => {
      assert.deepEqual(before, { columns: 40, rows: 20 })
      assert.deepEqual(after, { columns: 20, rows: 5 })
    },
  }),
)
