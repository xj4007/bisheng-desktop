export const ENTERPRISE_LOGIN_PROTOCOL = 'sanyunbuddy'
export const ENTERPRISE_LOGIN_DEV_PROTOCOL = 'sanyunbuddy-dev'
const LEGACY_ENTERPRISE_LOGIN_PROTOCOLS = ['bisheng', 'bisheng-dev']

function acceptedProtocols(options = {}) {
  const protocols = options.protocols
  if (protocols === undefined) return [ENTERPRISE_LOGIN_PROTOCOL, ENTERPRISE_LOGIN_DEV_PROTOCOL, ...LEGACY_ENTERPRISE_LOGIN_PROTOCOLS]
  if (!Array.isArray(protocols) || protocols.length === 0 || protocols.some(value => typeof value !== 'string' || !/^[a-z][a-z0-9+.-]{1,62}$/.test(value))) {
    throw new Error('The enterprise login protocol configuration is invalid.')
  }
  return [...new Set(protocols)]
}

function isEnterpriseLoginProtocol(protocol, options) {
  return acceptedProtocols(options).some(value => protocol === `${value}:`)
}

function isLoopbackHost(hostname) {
  return hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1'
}

// Keep the legacy API name for broker/client compatibility. It now covers all
// non-loopback HTTP origins, including public IPs and domain names.
export function isInsecurePrivateHttpOrigin(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' && !isLoopbackHost(url.hostname)
  } catch {
    return false
  }
}

export function normalizeEnterpriseServerUrl(value, options = {}) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('The 三云Buddy platform address is not a valid URL.')
  }
  if (url.username || url.password) {
    throw new Error('The 三云Buddy platform address cannot contain credentials.')
  }
  if (url.search || url.hash) {
    throw new Error('The 三云Buddy platform address must not contain a query or fragment.')
  }
  const base = url.origin + url.pathname.replace(/\/+$/u, '')
  if (url.protocol === 'https:') {
    return base
  }
  if (url.protocol === 'http:') {
    if (isLoopbackHost(url.hostname) || options.allowInsecurePrivateHttp === true) {
      return base
    }
    throw new Error('HTTP addresses require explicit confirmation.')
  }
  throw new Error('The 三云Buddy platform address must use HTTP or HTTPS.')
}

/** Resolve platform routes below the configured reverse-proxy prefix. */
export function resolveEnterpriseUrl(path, base) {
  const root = new URL(base)
  const prefix = root.pathname.replace(/\/+$/u, '')
  if (typeof path !== 'string' || path.startsWith('//') || /[\\\s]/u.test(path)) {
    throw new Error('Enterprise request left the confirmed platform origin or base path.')
  }
  const target = new URL(path.replace(/^\//u, ''), root.origin + prefix + '/')
  if (!['http:', 'https:'].includes(root.protocol) || root.username || root.password || root.search || root.hash ||
      target.origin !== root.origin || target.username || target.password ||
      (prefix && target.pathname !== prefix && !target.pathname.startsWith(prefix + '/'))) {
    throw new Error('Enterprise request left the confirmed platform origin or base path.')
  }
  return target
}

export function parseEnterpriseLoginDeepLink(value, options = {}) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('The enterprise login link is not a valid URL.')
  }
  if (
    !isEnterpriseLoginProtocol(url.protocol, options) ||
    url.hostname !== 'login' ||
    (url.pathname !== '' && url.pathname !== '/') ||
    url.username ||
    url.password ||
    url.hash
  ) {
    throw new Error('The enterprise login link has an unsupported destination.')
  }
  const entries = [...url.searchParams.entries()]
  let serverUrl
  let identityTicket
  for (const [key, value] of entries) {
    if (key === 'server') {
      if (serverUrl !== undefined) throw new Error('The enterprise login link must contain only one server parameter.')
      serverUrl = value
    } else if (key === 'identity_ticket') {
      if (identityTicket !== undefined || !/^[A-Za-z0-9_-]{43}$/u.test(value)) {
        throw new Error('The enterprise login link has an invalid identity ticket.')
      }
      identityTicket = value
    } else {
      throw new Error('The enterprise login link contains an unsupported parameter.')
    }
  }
  if (serverUrl === undefined) {
    throw new Error('The enterprise login link must contain one server parameter.')
  }
  const normalizedServerUrl = normalizeEnterpriseServerUrl(serverUrl, options)
  const canonical = new URL(`${url.protocol}//login`)
  canonical.searchParams.set('server', normalizedServerUrl)
  if (identityTicket !== undefined) canonical.searchParams.set('identity_ticket', identityTicket)
  return {
    url: canonical.toString(),
    serverUrl: normalizedServerUrl,
    ...(identityTicket !== undefined ? { identityTicket } : {})
  }
}

export function enterpriseLoginDeepLinkFromArgv(argv, options = {}) {
  const protocols = acceptedProtocols(options)
  for (const argument of argv) {
    const lower = argument.toLowerCase()
    if (!protocols.some(protocol => lower.startsWith(`${protocol}://`))) continue
    try {
      return parseEnterpriseLoginDeepLink(argument, options)
    } catch {
      continue
    }
  }
  return undefined
}

export const WORKBENCH_LINK_ACTIONS = ['try', 'publish', 'status', 'apply']

/**
 * F009 D1 (plan v1.4 §4.8 item 6): `bisheng://workbench/{try,publish,status,apply}?path=<absolute project path>`.
 * `apply` is still parsed so links copied from older prompts get an answer, but it no longer applies for
 * anything: the Desktop only tells the employee to ask an administrator for the permission.
 * The link can only *ask*; the Desktop checks the directory, shows a native confirmation and writes
 * the outcome to the project's `.bisheng/desktop-publish.json`.
 */
export function parseWorkbenchDeepLink(value, options = {}) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('The workbench link is not a valid URL.')
  }
  if (!isEnterpriseLoginProtocol(url.protocol, options) || url.hostname !== 'workbench' || url.username || url.password || url.hash) {
    throw new Error('The workbench link has an unsupported destination.')
  }
  const action = url.pathname.replace(/^\/+/, '').replace(/\/+$/, '')
  if (!WORKBENCH_LINK_ACTIONS.includes(action)) throw new Error('The workbench link names an unknown action.')
  const entries = [...url.searchParams.entries()]
  // `path`, plus — on publish only — `rebase=online`: the employee merged the newer online version and publishes on top of it.
  const names = entries.map(([name]) => name)
  const rebaseEntries = entries.filter(([name]) => name === 'rebase')
  if (names.filter(name => name === 'path').length !== 1 || names.some(name => name !== 'path' && name !== 'rebase') ||
      rebaseEntries.length > 1 || (rebaseEntries.length && (action !== 'publish' || rebaseEntries[0][1] !== 'online'))) {
    throw new Error('The workbench link takes one path parameter, plus rebase=online on publish only.')
  }
  const rebaseOnline = rebaseEntries.length === 1
  const path = entries.find(([name]) => name === 'path')[1]
  // Absolute, platform-native paths only: no URLs, no relative segments, no control characters.
  if (typeof path !== 'string' || path.length === 0 || path.length > 4096 || /[\0-\x1f\x7f]/.test(path) ||
      !(path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path)) || /(^|[\\/])\.\.([\\/]|$)/.test(path)) {
    throw new Error('The workbench link must carry an absolute project path.')
  }
  const canonical = new URL(`${url.protocol}//workbench/${action}`)
  canonical.searchParams.set('path', path)
  if (rebaseOnline) canonical.searchParams.set('rebase', 'online')
  return { url: canonical.toString(), action, path, ...(rebaseOnline ? { rebaseOnline: true } : {}) }
}

export function workbenchDeepLinkFromArgv(argv, options = {}) {
  const protocols = acceptedProtocols(options)
  for (const argument of argv) {
    const lower = argument.toLowerCase()
    if (!protocols.some(protocol => lower.startsWith(`${protocol}://workbench/`))) continue
    try {
      return parseWorkbenchDeepLink(argument, options)
    } catch {
      continue
    }
  }
  return undefined
}
