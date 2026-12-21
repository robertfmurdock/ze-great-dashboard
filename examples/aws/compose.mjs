// Operator-owned example for one dedicated widget credential map.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isMap, parseDocument } from 'yaml'

const [, , release, configuration, grantFile, output] = process.argv
const json = async (path) => JSON.parse(await readFile(path, 'utf8'))
const document = parseDocument(await readFile(join(release, 'template.yml'), 'utf8'))
if (document.errors.length) throw new Error('Invalid packaged template')
const fn = ['Resources', 'ServerFunction']
const variables = document.getIn([...fn, 'Properties', 'Environment', 'Variables'])
if (document.getIn([...fn, 'Type']) !== 'AWS::Lambda::Function' || !isMap(variables))
  throw new Error('Expected the packaged Lambda ServerFunction environment. Review the upgrade.')
const parameters = await json(join(release, 'parameters.json'))
const parameter = (name) => parameters.find((p) => p.ParameterKey === name)?.ParameterValue
if (parameter('EnablePrereleaseFeatures') !== 'true' || !parameter('ApprovedViewerPolicy'))
  throw new Error(
    'Package with ENABLE_PRERELEASE_FEATURES=true and a reviewed ApprovedViewerPolicy',
  )

const operator = await json(configuration)
for (const key of Object.keys(operator))
  if (!['settings', 'bearerSecretArn'].includes(key))
    throw new Error(`Unsupported override ${key}. Use settings or bearerSecretArn.`)
const { settings = {}, bearerSecretArn } = operator
if (!settings || typeof settings !== 'object' || Array.isArray(settings))
  throw new Error('Supply settings as a JSON object')
if (
  typeof bearerSecretArn !== 'string' ||
  !/^arn:aws:secretsmanager:[a-z0-9-]+:\d{12}:secret:[\w/+=.@-]+-[A-Za-z0-9]{6}$/.test(
    bearerSecretArn,
  )
)
  throw new Error('Supply the exact commercial Secrets Manager ARN for the dedicated bearer map')
if (bearerSecretArn === parameter('SecretReference'))
  throw new Error('Use a separate secret for widget bearers')
const grants = await json(grantFile)
const grant = grants?.[0]
if (
  !Array.isArray(grants) ||
  !grant ||
  grants.length !== 1 ||
  Object.keys(grant).length !== 4 ||
  !['credential', 'endpoint', 'integrity', 'resource'].every((key) => Object.hasOwn(grant, key)) ||
  !Object.values(grant).every((value) => typeof value === 'string' && value.length > 0) ||
  !grant.endpoint.startsWith('https://') ||
  JSON.stringify(grants).includes('{{resolve:')
)
  throw new Error('Supply one HTTPS widget grant with integrity, endpoint, resource and credential')

function add(name, value) {
  if (variables.has(name)) throw new Error(`Dashboard owns ${name}. Review the packaged template.`)
  variables.set(name, value)
}
add('WIDGET_GRANTS', JSON.stringify(grants))
add('WIDGET_BEARERS', `{{resolve:secretsmanager:${bearerSecretArn}:SecretString}}`)
for (const [name, value] of Object.entries(settings)) {
  if (variables.has(name)) throw new Error(`Remove conflicting setting ${name} from settings`)
  if (name !== 'TEMPLATE_WAIT_MS' || typeof value !== 'string' || !/^\d{1,4}$/.test(value))
    throw new Error(
      `Unsupported setting ${name}. Only TEMPLATE_WAIT_MS (0–9999 as text) is supported.`,
    )
  add(name, value)
}

const policy = {
  Version: '2012-10-17',
  Statement: [
    { Effect: 'Allow', Action: 'secretsmanager:GetSecretValue', Resource: bearerSecretArn },
  ],
}
await mkdir(output)
await writeFile(join(output, 'template.yml'), document.toString({ lineWidth: 0 }))
await writeFile(join(output, 'execution-policy.json'), `${JSON.stringify(policy, null, 2)}\n`)
