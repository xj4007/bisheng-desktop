import { beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ isPackaged: true, setAsDefaultProtocolClient: vi.fn() }))

vi.mock('electron', () => ({
  app: {
    get isPackaged() { return mock.isPackaged },
    getAppPath: () => process.cwd(),
    setAsDefaultProtocolClient: mock.setAsDefaultProtocolClient
  }
}))

import { parseWorkbenchLink, registerEnterpriseLoginProtocol, workbenchLinkFromArgv } from '../packages/dsh-desktop-enterprise/desktop/login-link'

describe('enterprise login protocol registration', () => {
  beforeEach(() => {
    mock.isPackaged = true
    mock.setAsDefaultProtocolClient.mockClear()
  })

  it('registers the current and legacy login schemes for a packaged app', () => {
    registerEnterpriseLoginProtocol()
    expect(mock.setAsDefaultProtocolClient.mock.calls.map(([scheme]) => scheme)).toEqual([
      'sanyunbuddy',
      'bisheng',
      'bisheng-dev'
    ])
  })

  it('registers the development and legacy login schemes for a development build', () => {
    mock.isPackaged = false
    registerEnterpriseLoginProtocol()
    expect(mock.setAsDefaultProtocolClient.mock.calls.map(([scheme]) => scheme)).toEqual([
      'sanyunbuddy-dev',
      'bisheng',
      'bisheng-dev'
    ])
    expect(mock.setAsDefaultProtocolClient).toHaveBeenCalledWith('bisheng', process.execPath, [expect.any(String)])
  })
})

describe('workbench deep links', () => {
  beforeEach(() => {
    mock.isPackaged = true
  })

  it('accepts the current and the legacy schemes', async () => {
    await expect(parseWorkbenchLink('sanyunbuddy://workbench/try?path=%2Fp')).resolves.toMatchObject({ action: 'try', path: '/p' })
    await expect(parseWorkbenchLink('bisheng://workbench/try?path=%2Fp')).resolves.toMatchObject({ action: 'try', path: '/p' })
    await expect(workbenchLinkFromArgv(['app', 'bisheng://workbench/publish?path=%2Fp'])).resolves.toMatchObject({ action: 'publish' })
  })
})
