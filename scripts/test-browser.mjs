import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { cpus } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveAuth0FunctionalEnvironment } from './auth0-functional-env.mjs'
import { requestAllowedToken } from './auth0-functional-provider.mjs'
import { omitBrowserStep, timeBrowserStep } from './browser-cost.mjs'
import { startBrowserFixture } from './browser-fixture.mjs'
import { measureBrowser, sampleDirectory } from './browser-measurements.mjs'
import { playwrightEvidenceOptions } from './check-evidence.mjs'
import { fixtureSpki } from './incident-fixture.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const useDocker = process.env.PLAYWRIGHT_DOCKER !== '0'
const noBuild = process.argv.includes('--no-build')
const requested = process.argv.slice(2).filter((argument) => argument !== '--no-build')
const measure = requested.find((arg) => arg.startsWith('--measure='))
const measurementDirectory = measure && sampleDirectory(measure.slice('--measure='.length))
const playwrightArguments = requested.filter((arg) => arg !== measure)
const runInstalledSuite = requested.length === 0
const checkResultsDirectory = process.env.CHECK_RESULTS_DIR
if (measurementDirectory && (process.env.CI || checkResultsDirectory))
  throw Error('Use --measure only in local browser runs')
const playwrightVersion = require('@playwright/test/package.json').version
const composeProject = `ze-great-dashboard-browser-${process.pid}`
const composeNetwork = `${composeProject}_default`
const composeArgs = ['compose', '--project-name', composeProject, '-f', 'compose.playwright.yml']
const npmCli = process.env.npm_execpath
const npmCommand = npmCli ? process.execPath : 'npm'
const evidenceOptions = playwrightEvidenceOptions(checkResultsDirectory)
if (evidenceOptions) {
  playwrightArguments.push(...evidenceOptions.arguments)
  process.env.PLAYWRIGHT_JUNIT_OUTPUT_FILE = evidenceOptions.junitOutputFile
}

const playwrightCli = require.resolve('@playwright/test/cli')

let activeChild
let interruptedBy
const interruption = new AbortController()

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    interruptedBy ??= signal
    if (interruption.signal.aborted) return
    interruption.abort()
    activeChild?.kill(signal)
  })
}

function run(command, args, { captureOutput = false, env = process.env, drain = false } = {}) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      stdio: captureOutput ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    })
    let output = ''
    if (!drain) activeChild = child
    if (captureOutput) {
      child.stdout.on('data', (chunk) => {
        output += chunk
      })
    }
    child.once('error', rejectRun)
    child.once('exit', (code, signal) => {
      if (activeChild === child) activeChild = undefined
      resolveRun({ exitCode: code ?? (signal ? 1 : 0), output })
    })
  })
}

// Cleanup must wait for every started operation, even when one fails immediately.
async function joinSteps(...steps) {
  const results = await Promise.allSettled(steps)
  const failed = results.find((result) => result.status === 'rejected')
  if (failed) throw failed.reason
  return results.map((result) => result.value)
}

function websocketEndpoint(portOutput) {
  const match = /^127\.0\.0\.1:(\d{1,5})\s*$/.exec(portOutput)
  const port = Number(match?.[1])
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error(
      `Docker Compose returned a non-loopback Playwright endpoint: ${JSON.stringify(portOutput.trim())}`,
    )
  }
  return `ws://127.0.0.1:${port}/`
}

function browserTestEnvironment(environment) {
  if (environment.NO_COLOR === undefined) return environment

  // Playwright forces color in its worker processes. Node warns when that conflicts with the
  // caller's NO_COLOR preference, so remove the conflicting variable and explicitly preserve
  // plain reporter output.
  const { NO_COLOR: _noColor, ...withoutNoColor } = environment
  return { ...withoutNoColor, DEBUG_COLORS: '0' }
}

let exitCode = 0
const composeEnvironment = {
  ...process.env,
  PLAYWRIGHT_VERSION: playwrightVersion,
  FIXTURE_SPKI: fixtureSpki,
}
let composeAttempted = false
let dashboardFixture

try {
  if (!runInstalledSuite) {
    await omitBrowserStep(checkResultsDirectory, 'installed')
    await omitBrowserStep(checkResultsDirectory, 'consumer')
  }
  if (!useDocker) await omitBrowserStep(checkResultsDirectory, 'compose')
  let testEnvironment = process.env

  // Ordinary developer and PR checks retain the existing browser suite. Trusted main resolves
  // the encrypted credentials and treats any retrieval or minting failure as release-breaking.
  let auth0Bootstrap
  let sensitiveValues = []
  const authentication = timeBrowserStep(checkResultsDirectory, 'auth0', async () => {
    const auth0 =
      process.env.AUTH0_FUNCTIONAL_SKIP === 'true'
        ? { available: false, reason: 'disabled for this ref' }
        : await resolveAuth0FunctionalEnvironment()
    if (auth0.available) {
      const token = await requestAllowedToken(auth0.credentials)
      auth0Bootstrap = JSON.stringify(token)
      sensitiveValues = [...auth0.credentials.secretValues, token.accessToken]
    } else if (!process.env.AUTH0_FUNCTIONAL_SKIP && auth0.reason) {
      console.log(`SKIP Auth0 token browser acceptance: ${auth0.reason}`)
    }
  })

  function startBrowsers() {
    return timeBrowserStep(checkResultsDirectory, 'compose', async () => {
      composeAttempted = true
      const result = await run(
        'docker',
        [...composeArgs, 'up', '--detach', '--wait', '--wait-timeout', '60'],
        {
          env: composeEnvironment,
        },
      )
      if (result.exitCode === 0 && !interruptedBy) {
        async function endpoint(service) {
          const port = await run('docker', [...composeArgs, 'port', service, '3000'], {
            captureOutput: true,
            env: composeEnvironment,
          })
          if (port.exitCode) throw Error(`Cannot locate ${service} browser`)
          return websocketEndpoint(port.output)
        }
        testEnvironment = {
          ...process.env,
          PW_TEST_CONNECT_WS_ENDPOINT: await endpoint('playwright'),
          PW_UPGRADE_ENDPOINT: await endpoint('widget-upgrades'),
        }
      }
      return result
    })
  }

  if (noBuild && useDocker && !interruptedBy) {
    const [, browsers] = await joinSteps(authentication, startBrowsers())
    exitCode = browsers.exitCode
  } else {
    await authentication
    if (!noBuild && !interruptedBy) {
      exitCode = (await run(npmCommand, [...(npmCli ? [npmCli] : []), 'run', 'build:packages']))
        .exitCode
    }
    if (exitCode === 0 && !interruptedBy && useDocker) exitCode = (await startBrowsers()).exitCode
  }

  const logicalCpus = cpus().length
  const workers = logicalCpus === 12 ? 8 : Math.floor(logicalCpus / 2)
  const overlap =
    noBuild && checkResultsDirectory && !process.env.CI && runInstalledSuite && workers >= 2

  async function installed() {
    return (
      await run(process.execPath, ['scripts/test-widget-install.mjs'], {
        env: browserTestEnvironment(testEnvironment),
        // Let the synchronous wrapper reap its nested Playwright process before cleanup.
        drain: overlap,
      })
    ).exitCode
  }

  async function main() {
    await timeBrowserStep(checkResultsDirectory, 'dashboard', async () => {
      dashboardFixture = await startBrowserFixture({
        auth0: Boolean(auth0Bootstrap),
        sensitiveValues,
        network: useDocker ? composeNetwork : undefined,
        signal: interruption.signal,
      })
    })
    if (interruptedBy) return 1
    const environment = {
      ...testEnvironment,
      FIXTURE_SPKI: fixtureSpki,
      PW_TEST_DIRECTORY: dashboardFixture.directory,
      PW_TEST_ORIGIN: dashboardFixture.browserOrigin,
      PW_TEST_HTTP_ORIGIN: dashboardFixture.httpOrigin,
      PW_TEST_ASSET_ORIGIN: dashboardFixture.assetOrigin,
      PW_TEST_FIXTURE_BEARER: dashboardFixture.fixtureBearer,
      PW_TEST_HOSTS: JSON.stringify(dashboardFixture.hostnames),
      PW_TEST_NATIVE_BROWSER: useDocker ? '0' : '1',
      PW_AUTH0_BROWSER_ORIGIN: dashboardFixture.auth0Origin,
      PW_AUTH0_OIDC_BOOTSTRAP: auth0Bootstrap,
    }
    const args = overlap
      ? [...playwrightArguments, `--workers=${workers - 1}`]
      : playwrightArguments
    const launch = (directory) =>
      run(process.execPath, [playwrightCli, 'test', ...args], {
        env: browserTestEnvironment({ ...environment, PW_MEASURE_DIR: directory }),
      })
    if (measurementDirectory) {
      const conditions = {
        browser: useDocker ? 'docker' : 'native',
        playwrightVersion,
        auth0: Boolean(auth0Bootstrap),
      }
      return (await measureBrowser(measurementDirectory, conditions, launch)).exitCode
    }
    return (await timeBrowserStep(checkResultsDirectory, 'main', launch)).exitCode
  }

  if (exitCode === 0 && !interruptedBy) {
    if (overlap) {
      const [consumerCode, mainCode] = await joinSteps(installed(), main())
      exitCode = consumerCode || mainCode
    } else {
      if (runInstalledSuite) exitCode = await installed()
      if (exitCode === 0 && !interruptedBy) exitCode = await main()
    }
  }
} catch (error) {
  console.error(error)
  exitCode = 1
} finally {
  try {
    await dashboardFixture?.close()
  } catch (error) {
    console.error(error)
    exitCode ||= 1
  }
  if (composeAttempted) {
    try {
      const downExitCode = (
        await run('docker', [...composeArgs, 'down'], {
          env: composeEnvironment,
        })
      ).exitCode
      if (exitCode === 0) exitCode = downExitCode
    } catch (error) {
      console.error(error)
      if (exitCode === 0) exitCode = 1
    }
  }
}

if (interruptedBy) {
  exitCode = interruptedBy === 'SIGINT' ? 130 : 143
}
process.exitCode = exitCode
