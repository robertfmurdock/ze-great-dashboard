import { auth0Endpoint } from './auth0-functional-config.mjs'

export function requestAllowedToken(credentials) {
  return passwordToken('allowed user', credentials.allowedUser, credentials)
}

export async function requestAuth0Tokens(credentials) {
  return {
    allowedToken: await requestAllowedToken(credentials),
    unlistedToken: await passwordToken('unlisted user', credentials.unlistedUser, credentials),
  }
}

async function passwordToken(label, user, credentials) {
  const response = await fetch(`https://${auth0Endpoint.domain}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'http://auth0.com/oauth/grant-type/password-realm',
      realm: auth0Endpoint.connection,
      username: user.login,
      password: user.password,
      audience: auth0Endpoint.audience,
      scope: 'openid profile read:dashboard',
      client_id: auth0Endpoint.testRunnerClientId,
      client_secret: credentials.testRunner.clientSecret,
    }),
  })
  if (!response.ok)
    throw new Error(`Auth0 ${label} token request failed with status ${response.status}.`)
  const json = await response.json()
  if (typeof json.access_token !== 'string' || typeof json.expires_in !== 'number')
    throw new Error('Auth0 did not return a user access token.')
  return {
    accessToken: json.access_token,
    expiresAt: Math.floor(Date.now() / 1000) + json.expires_in,
    scope: typeof json.scope === 'string' ? json.scope : 'openid profile read:dashboard',
    tokenType: typeof json.token_type === 'string' ? json.token_type : 'Bearer',
  }
}
