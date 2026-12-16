import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, test } from 'vitest'
import { releaseFixture, root, version } from './fixtures.mjs'

async function files(directory) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
}

describe('Staged packages', () => {
  test(
    'client ships dependency-free versioned assets without GitLab hostnames',
    mint({
      setup: () => releaseFixture().staged,
      exercise: (stagingRoot) => files(join(stagingRoot, 'client', 'client')),
      verify: async (publishedClientFiles, stagingRoot) => {
        const clientManifest = JSON.parse(
          await readFile(join(stagingRoot, 'client', 'package.json'), 'utf8'),
        )
        assert.equal(clientManifest.name, '@continuous-excellence/ze-great-dashboard-client')
        assert.equal(clientManifest.version, version)
        assert.equal(clientManifest.dependencies, undefined)
        assert.equal(clientManifest.devDependencies, undefined)
        assert.match(
          await readFile(join(stagingRoot, 'client', 'README.md'), 'utf8'),
          /not an importable/,
        )
        assert.match(
          await readFile(join(stagingRoot, 'client', 'client', 'index.html'), 'utf8'),
          /__ASSET_PATH__/,
        )
        for (const file of publishedClientFiles) {
          assert.doesNotMatch(await readFile(file, 'utf8'), /gitlab\.com/i, file)
        }
        const clientBundle = (await readdir(join(stagingRoot, 'client', 'client', 'assets'))).find(
          (name) => name.endsWith('.js'),
        )
        assert.ok(clientBundle)
        assert.match(
          await readFile(join(stagingRoot, 'client', 'client', 'assets', clientBundle), 'utf8'),
          /9\.8\.7/,
        )
      },
    }),
  )
  test(
    'AWS ships deployment tooling without client assets or workspace imports',
    mint({
      setup: () => releaseFixture().staged,
      exercise: (stagingRoot) => files(join(stagingRoot, 'aws')),
      verify: async (publishedFiles, stagingRoot) => {
        const manifest = JSON.parse(
          await readFile(join(stagingRoot, 'aws', 'package.json'), 'utf8'),
        )
        assert.equal(manifest.license, 'MIT')
        assert.match(await readFile(join(stagingRoot, 'aws', 'LICENSE'), 'utf8'), /MIT License/)
        assert.match(
          await readFile(join(stagingRoot, 'aws', 'bootstrap', 'core-v1.yml'), 'utf8'),
          /BootstrapContractVersion/,
        )
        assert.deepEqual(Object.keys(manifest.dependencies).sort(), ['fflate', 'yaml', 'zod'])
        assert.deepEqual(
          publishedFiles.filter(
            (file) => file.includes('/aws/client/') || file.endsWith('board-config.schema.json'),
          ),
          [],
        )
        assert.ok(publishedFiles.every((file) => !file.endsWith('.ts') || file.endsWith('.d.ts')))
        for (const file of publishedFiles.filter(
          (file) => file.endsWith('.js') || file.endsWith('.d.ts'),
        )) {
          const contents = await readFile(file, 'utf8')
          assert.doesNotMatch(
            contents,
            /@continuous-excellence\/ze-great-dashboard@|@ze-great-dashboard\/(?:shared|core)/,
          )
          assert.doesNotMatch(contents, /from ['"].*\.ts['"]|import\(['"].*\.ts['"]\)/)
        }
      },
    }),
  )
  test(
    'AWS ships installation and deployment guidance for package consumers',
    mint({
      setup: () => join(releaseFixture().staged, 'aws', 'README.md'),
      exercise: (path) => readFile(path, 'utf8'),
      verify: async (stagedReadme) => {
        const rootReadme = await readFile(join(root, 'README.md'), 'utf8')
        assert.notEqual(stagedReadme, rootReadme)
        assert.match(
          stagedReadme,
          /npm install --save-exact @continuous-excellence\/ze-great-dashboard-aws/,
        )
        assert.match(stagedReadme, /board\.yaml/)
        assert.match(stagedReadme, /ze-great-dashboard-aws package/)
        assert.match(stagedReadme, /AWS bootstrap guide/)
        assert.match(stagedReadme, /docs\/aws-setup\.md/)
        assert.match(stagedReadme, /private AWS Lambda/)
        assert.match(stagedReadme, /consumer-owned gateway/)
        assert.match(
          stagedReadme,
          /resolves configured `token_env` names only at\s+Lambda cold start/,
        )
      },
    }),
  )
})
