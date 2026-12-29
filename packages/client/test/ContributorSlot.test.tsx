import { mint } from '@continuous-excellence/testmints-js/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ContributorSlot, transferSession } from '../src/ContributorSlot.tsx'

describe('Head commit slot eligibility', () => {
  for (const [name, state, consent, expected] of [
    ['offers the external slot for complete, approved credits', 'complete', true, true],
    ['withholds partial credits even when names are available', 'partial', true, false],
    ['withholds complete credits without consent', 'complete', false, false],
  ] as const)
    it(
      name,
      mint({
        setup: () => ({
          panel: {
            id: 'build',
            type: 'pipeline-status',
            contributors: consent,
            contributors_widget: {
              url: 'https://widgets.example.org/credits.mjs',
              integrity: 'sha256-9mYBrjoY+5DdWktkhG2la3uM8eVT06swlFaM6ZQ5IB8=',
              security_policy: {
                url: 'https://widgets.example.org/credits.txt',
                integrity: 'sha256-qYsTyqn6bs4LEWWA69rLicVjU54BHZhrQM1APAV9j14=',
              },
            },
          },
          evidence: { state, author: 'Alex', coAuthors: ['Sam'] },
        }),
        exercise: ({ panel, evidence }) =>
          render(
            <ContributorSlot
              panel={panel}
              envelope={undefined}
              signal={{ contributors: evidence }}
              prerelease
            />,
          ),
        verify: () => expect(screen.queryByText('External') !== null).toBe(expected),
      }),
    )
})

const names = { author: 'Alex', coAuthors: ['Sam', 'Jo', 'Sam'] }
const run = '42'
const commit = 'b'.repeat(40)
const evidence = {
  sourceRunId: run,
  sourceCommit: commit,
  contributors: { state: 'complete' as const, ...names },
}

for (const [scenario, change, expected] of [
  ['known crew', {}, { run, commit, data: names, selection: 'contributors-v1' }],
  ['missing run', { sourceRunId: undefined }, undefined],
  ['missing commit', { sourceCommit: undefined }, undefined],
  ['partial credits', { contributors: { state: 'partial', ...names } }, undefined],
] as const)
  it(
    `artwork session with ${scenario}`,
    mint({
      setup: () => ({ observation: { ...evidence, ...change } }),
      exercise: ({ observation }) => transferSession(observation, 'contributors-v1', true),
      verify: (result) => expect(result).toEqual(expected),
    }),
  )

for (const [scenario, selection, consent, change, expected] of [
  ['no name collection', ['headSha'], false, { contributors: undefined }, { headSha: commit }],
  [
    'partial names',
    ['headSha', 'author', 'coAuthors'],
    true,
    { contributors: { state: 'partial', ...names } },
    { headSha: commit },
  ],
  ['missing consent', ['headSha', 'author', 'coAuthors'], false, {}, undefined],
  ['missing SHA', ['headSha'], true, { sourceCommit: undefined }, undefined],
  ['only the author', ['author'], true, {}, { author: names.author }],
  ['ordered co-authors', ['coAuthors'], true, {}, { coAuthors: names.coAuthors }],
  [
    'independently verified names',
    ['headSha', 'author'],
    true,
    { sourceCommit: undefined },
    { author: names.author },
  ],
] as const)
  it(
    `sends only verified build fields with ${scenario}`,
    mint({
      setup: () => ({ observation: { ...evidence, ...change } }),
      exercise: ({ observation }) => transferSession(observation, [...selection], consent),
      verify: (result) => expect(result?.data).toEqual(expected),
    }),
  )
