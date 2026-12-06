import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { resolveDesktopIdentity, resolveDesktopProtocolScheme } from '../../src/main/shell/product-identity'

const appData = join('/temporary', 'app-data')
const downstream = {
  dshDesktopIdentity: {
    productName: '三云Buddy',
    userDataDirectory: 'sanyunbuddy',
    developmentUserDataDirectory: 'sanyunbuddy-dev',
    protocolScheme: 'sanyunbuddy',
    legacyUserDataDirectory: 'bisheng',
    legacyDevelopmentUserDataDirectory: 'bisheng-dev'
  }
}
const resolve = (metadata: unknown, packaged = true, env: NodeJS.ProcessEnv = {}) => resolveDesktopIdentity(metadata, packaged, appData, env)
const resolveAt = (metadata: unknown, packaged: boolean, appDataPath: string) => resolveDesktopIdentity(metadata, packaged, appDataPath)

const temporaryRoots: string[] = []
async function temporaryAppData(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'dsh-identity-'))
  temporaryRoots.push(root)
  return root
}
afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

describe('explicit Desktop product identity', () => {
  it('preserves production and unpackaged DSH paths without metadata', () => {
    expect(resolve({})).toEqual({ name: 'DSH Desktop', userData: join(appData, 'dsh-desktop') })
    expect(resolve({}, false)).toEqual({ name: 'DSH Desktop Dev', userData: join(appData, 'dsh-desktop-dev') })
    expect(resolve({ dshDesktopChannel: 'development' })).toEqual(resolve({}, false))
  })

  it('uses the default DSH scheme and a downstream configured scheme', () => {
    expect(resolveDesktopProtocolScheme({}, true)).toBe('dsh-desktop')
    expect(resolveDesktopProtocolScheme({}, false)).toBe('dsh-desktop-dev')
    expect(resolveDesktopProtocolScheme({ dshDesktopChannel: 'development' }, true)).toBe('dsh-desktop-dev')
    expect(resolveDesktopProtocolScheme(downstream, true)).toBe('sanyunbuddy')
    expect(resolveDesktopProtocolScheme(downstream, false)).toBe('sanyunbuddy-dev')
  })

  it('does not infer identity from enterprise packages, names or build branding', () => {
    expect(resolve({
      name: 'sanyunbuddy', productName: '三云Buddy', build: { productName: '三云Buddy', appId: 'io.sanyunbuddy' },
      dependencies: { 'dsh-desktop-enterprise': '0.1.0' }
    })).toEqual(resolve({}))
  })

  it('uses configured downstream data paths', () => {
    expect(resolve(downstream)).toEqual({ name: '三云Buddy', userData: join(appData, 'sanyunbuddy') })
    expect(resolve(downstream, false)).toEqual({ name: '三云Buddy Dev', userData: join(appData, 'sanyunbuddy-dev') })
    expect(resolve({ ...downstream, dshDesktopChannel: 'development' })).toEqual(resolve(downstream, false))
  })

  it('uses generic worktree isolation, ignoring overrides in production', () => {
    expect(resolve(downstream, false, { DSH_DEV_PROFILE: 'sanyunbuddy-dev-agent' }).userData).toBe(join(appData, 'sanyunbuddy-dev-agent'))
    expect(resolve(downstream, true, { DSH_DEV_PROFILE: '../invalid' })).toEqual(resolve(downstream))
    expect(resolve(downstream, false, { BISHENG_DEV_USER_DATA: '/old/override' })).toEqual(resolve(downstream, false))
  })

  it('does not derive storage from a renamed product', () => {
    const renamed = { dshDesktopIdentity: { ...downstream.dshDesktopIdentity, productName: 'New Product' } }
    expect(resolve(renamed).userData).toBe(resolve(downstream).userData)
  })

  it('moves a legacy user-data directory to the configured one', async () => {
    const root = await temporaryAppData()
    await mkdir(join(root, 'bisheng'))
    await writeFile(join(root, 'bisheng', 'settings.yaml'), 'legacy')
    expect(resolveAt(downstream, true, root)).toEqual({ name: '三云Buddy', userData: join(root, 'sanyunbuddy') })
    expect(existsSync(join(root, 'bisheng'))).toBe(false)
    expect(existsSync(join(root, 'sanyunbuddy', 'settings.yaml'))).toBe(true)
  })

  it('keeps an existing configured directory and leaves the legacy one untouched', async () => {
    const root = await temporaryAppData()
    await mkdir(join(root, 'bisheng'))
    await mkdir(join(root, 'sanyunbuddy'))
    expect(resolveAt(downstream, true, root).userData).toBe(join(root, 'sanyunbuddy'))
    expect(existsSync(join(root, 'bisheng'))).toBe(true)
  })

  it.each([null, [], {}, { productName: 'Product' }])('rejects malformed configured identity %j', value => {
    expect(() => resolve({ dshDesktopIdentity: value })).toThrow('dshDesktopIdentity')
  })

  it.each(['', ' Product', 'A/B', 'A\\B', 'A\nB'])('rejects invalid product name %j', productName => {
    expect(() => resolve({ dshDesktopIdentity: { ...downstream.dshDesktopIdentity, productName } })).toThrow('productName')
  })

  it.each(['../profile', '/tmp/profile', 'a/b', 'a\\b', '..', 'name.', 'CON', 'nul.txt', ''])('rejects unsafe directory %j', value => {
    for (const field of ['userDataDirectory', 'developmentUserDataDirectory', 'legacyUserDataDirectory', 'legacyDevelopmentUserDataDirectory']) {
      expect(() => resolve({ dshDesktopIdentity: { ...downstream.dshDesktopIdentity, [field]: value } })).toThrow(field)
    }
    expect(() => resolve(downstream, false, { DSH_DEV_PROFILE: value || '../invalid' })).toThrow('DSH_DEV_PROFILE')
  })

  it.each(['', 'BISHENG', 'bisheng-dev', 'bisheng/callback', 'dsh desktop'])('rejects invalid protocol scheme %j', protocolScheme => {
    expect(() => resolveDesktopProtocolScheme({ dshDesktopIdentity: { ...downstream.dshDesktopIdentity, protocolScheme } }, true)).toThrow('protocolScheme')
  })

  it('rejects production/development data collisions including case-only differences', () => {
    expect(() => resolve({ dshDesktopIdentity: { ...downstream.dshDesktopIdentity, developmentUserDataDirectory: 'SANYUNBUDDY' } })).toThrow('separate')
    expect(() => resolve(downstream, false, { DSH_DEV_PROFILE: 'SANYUNBUDDY' })).toThrow('separate')
  })
})
