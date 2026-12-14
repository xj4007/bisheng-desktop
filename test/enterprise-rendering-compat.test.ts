import { afterEach, describe, expect, it, vi } from 'vitest'

const { appendSwitch } = vi.hoisted(() => ({ appendSwitch: vi.fn() }))

vi.mock('electron', () => ({ app: { commandLine: { appendSwitch } } }))

const modulePath = '../packages/dsh-desktop-enterprise/desktop/rendering-compat'

const setPlatform = (platform: NodeJS.Platform): void => {
  Object.defineProperty(process, 'platform', { value: platform, configurable: true })
}

describe('desktop rendering compatibility', () => {
  const platform = process.platform

  afterEach(() => {
    setPlatform(platform)
    appendSwitch.mockClear()
    vi.resetModules()
  })

  it('Windows 上关闭原生遮挡跟踪', async () => {
    setPlatform('win32')
    await import(modulePath)
    expect(appendSwitch).toHaveBeenCalledTimes(1)
    expect(appendSwitch).toHaveBeenCalledWith('disable-features', 'CalculateNativeWinOcclusion')
  })

  it('其它平台不追加开关', async () => {
    setPlatform('darwin')
    await import(modulePath)
    expect(appendSwitch).not.toHaveBeenCalled()
  })
})
