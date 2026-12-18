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
