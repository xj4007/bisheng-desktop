import { beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ isPackaged: true, setAsDefaultProtocolClient: vi.fn() }))

vi.mock('electron', () => ({
  app: {
    get isPackaged() { return mock.isPackaged },
    getAppPath: () => process.cwd(),
    setAsDefaultProtocolClient: mock.setAsDefaultProtocolClient
  }
}))

import { registerEnterpriseLoginProtocol } from '../packages/dsh-desktop-enterprise/desktop/login-link'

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
