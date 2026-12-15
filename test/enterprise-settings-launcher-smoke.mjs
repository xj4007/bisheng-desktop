import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { JSDOM } from 'jsdom'

const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' })
const globals = ['window', 'document', 'CustomEvent', 'IS_REACT_ACT_ENVIRONMENT']
const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, CustomEvent: dom.window.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true })) {
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
}
const links = new Set()
dom.window.dshDesktopEnterprise = { onLoginLink(callback) { links.add(callback); return () => links.delete(callback) } }
const primitives = {
  Menu: ({ anchor, open, children }) => React.createElement(React.Fragment, null, anchor, open ? children : null),
  MenuItemButton: ({ children, onSelect, disabled }) => React.createElement('button', { onClick: onSelect, disabled }, children),
  Modal: ({ open, children }) => open ? React.createElement('div', null, children) : null
}
const source = await readFile(new URL('../packages/dsh-desktop-enterprise/client.js', import.meta.url), 'utf8')
let definition
dom.window.__ModuleLoader__ = { load: value => { definition = value } }
// The account surface reads display metadata from the host; drive it per case.
let accountState = { connected: false }
const requests = []
runInNewContext(source.replace('exports.apply = apply', 'exports.launcherTest = { AccountLauncher, RemoteSettings, PlanUnconfiguredHint, registerPlanUnconfiguredHint }; exports.apply = apply'), {
  window: dom.window, document: dom.window.document, CustomEvent: dom.window.CustomEvent, AbortController,
  fetch: async (path, init) => {
    requests.push({ path, reason: init?.body ? JSON.parse(init.body).reason : undefined })
    return Response.json(accountState)
  }
})
const { AccountLauncher, RemoteSettings, PlanUnconfiguredHint, registerPlanUnconfiguredHint } = definition.factory(name => {
  if (name === 'react') return React
  if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitives
  throw Error('Unexpected enterprise client import: ' + name)
}).launcherTest
const root = createRoot(dom.window.document.getElementById('root'))
const sections = [], fallback = [], close = [], focus = []
const t = key => key === 'numberLocale' ? 'en-US' : key
try {
  await act(async () => root.render(React.createElement(AccountLauncher, { wide: true, settingsOpen: false, openSettings: () => fallback.push('open'), openSettingsSection: id => sections.push(id), t })))
  assert.equal(links.size, 1)
  await act(async () => { for (const callback of links) callback('bisheng://enterprise-login') })
  assert.deepEqual(sections, ['enterprise-account'])
  await act(async () => {
    for (const id of ['desktop-ai-access', 'desktop-about', 'unowned-section']) dom.window.dispatchEvent(new dom.window.CustomEvent('dsh-desktop:open-settings-section', { detail: { id } }))
  })
  assert.deepEqual(sections, ['enterprise-account', 'desktop-ai-access', 'desktop-about'])
  assert.deepEqual(fallback, [])
  await act(async () => root.render(React.createElement(AccountLauncher, { wide: false, settingsOpen: false, openSettings: () => fallback.push('fallback'), t })))
  assert.equal(links.size, 1)
  await act(async () => { for (const callback of links) callback('bisheng://enterprise-login') })
  assert.deepEqual(fallback, ['fallback'])
  await act(async () => root.render(React.createElement(RemoteSettings, { section: 'ai-access', close: () => close.push('close'), focusShell: direction => focus.push(direction), t })))
  assert.equal(links.size, 0)
  await act(async () => {
    dom.window.dispatchEvent(new dom.window.CustomEvent('dsh-desktop:close-settings'))
    for (const detail of [{ section: 'ai-access', direction: 'previous' }, { section: 'other', direction: 'next' }, { section: 'ai-access', direction: 'invalid' }, { section: 'ai-access', direction: 'next' }]) dom.window.dispatchEvent(new dom.window.CustomEvent('dsh-desktop:settings-focus', { detail }))
  })
  assert.deepEqual(close, ['close'])
  assert.deepEqual(focus, ['previous', 'next'])
  await act(async () => root.unmount())
  dom.window.dispatchEvent(new dom.window.CustomEvent('dsh-desktop:close-settings'))
  dom.window.dispatchEvent(new dom.window.CustomEvent('dsh-desktop:settings-focus', { detail: { section: 'ai-access', direction: 'next' } }))
  assert.deepEqual(close, ['close'])
  assert.deepEqual(focus, ['previous', 'next'])

  // The account circle shows the platform avatar, and falls back to one initial of the login name.
  const avatarRoot = createRoot(dom.window.document.getElementById('root'))
  const avatar = () => dom.window.document.querySelector('.dshAccountAvatar')
  const mountAvatar = async key => {
    requests.length = 0
    await act(async () => avatarRoot.render(React.createElement(AccountLauncher, { key, wide: true, settingsOpen: false, openSettings: () => {}, t })))
  }
  try {
    await mountAvatar('signed-out')
    assert.equal(avatar().dataset.avatarVariant, 'signed-out')
    assert.equal(avatar().textContent, '')
    assert.equal(avatar().querySelector('svg') !== null, true)

    accountState = { connected: true, connectionKey: 'tenant-a', user: { id: 'u1', username: 'bella', display_name: 'Bella Chen', avatar: 'https://enterprise.example/avatar.png?sig=1' } }
    await mountAvatar('with-image')
    await act(async () => avatar().closest('button').click())
    const shown = [...dom.window.document.querySelectorAll('.dshAccountAvatar')]
    assert.equal(shown.length, 2)
    for (const node of shown) {
      assert.equal(node.dataset.avatarVariant, 'image')
      assert.equal(node.querySelector('img').getAttribute('src'), 'https://enterprise.example/avatar.png?sig=1')
      assert.equal(node.textContent, '')
    }
    assert.equal(requests.some(entry => entry.path === '/api/enterprise.profile.refresh' && entry.reason === 'account'), true)

    // A failed image asks once for a fresh signature, then stays on the letter.
    // Applying that signature immediately would retry a broken image whenever the signature changes.
    accountState = { ...accountState, user: { ...accountState.user, avatar: 'https://enterprise.example/avatar.png?sig=2' } }
    requests.length = 0
    await act(async () => {
      for (const img of dom.window.document.querySelectorAll('.dshAccountAvatar img')) img.dispatchEvent(new dom.window.Event('error'))
    })
    assert.deepEqual(requests.map(entry => entry.reason), ['image'])
    for (const node of dom.window.document.querySelectorAll('.dshAccountAvatar')) {
      assert.equal(node.dataset.avatarVariant, 'initial')
      assert.equal(node.textContent, 'B')
      assert.equal(node.querySelector('img'), null)
    }
    assert.equal(dom.window.document.body.textContent.includes('Bella Chen'), true)

    accountState = { connected: true, connectionKey: 'tenant-a', user: { id: 'u1', username: 'bella', display_name: 'Bella Chen' } }
    await mountAvatar('no-image')
    assert.equal(avatar().dataset.avatarVariant, 'initial')
    assert.equal(avatar().textContent, 'B')
    assert.equal(avatar().querySelector('img'), null)

    // The account menu shows the current tenant identity when the host provides it.
    accountState = { connected: true, connectionKey: 'tenant-b', tenant: { id: 't1', name: '个人版' }, user: { id: 'u2', username: 'bella', display_name: 'Bella Chen' } }
    await mountAvatar('with-tenant')
    await act(async () => avatar().closest('button').click())
    const identity = dom.window.document.querySelector('.dshAccountMenuIdentity')
    assert.equal(identity.querySelector('small').textContent, '个人版')

    // Personal-plan identity and unconfigured quota surface in the account menu.
    accountState = {
      connected: true,
      connectionKey: 'tenant-a',
      user: { id: 'u1', username: 'bella', display_name: 'Bella Chen' },
      tenant: { id: 't1', name: 'Personal', tenant_type: 'personal' },
      usage: { source: 'live', quota_state: 'available', used: 0, limit: 0, remaining: 0, quota_unconfigured: true }
    }
    await mountAvatar('unconfigured')
    await act(async () => avatar().closest('button').click())
    assert.equal(dom.window.document.querySelector('.dshAccountMenuIdentity small')?.textContent, 'personalPlan')
    assert.equal(dom.window.document.querySelector('.dshAccountMenuPlanHint')?.textContent, 'planUnconfigured')
    assert.equal(dom.window.document.querySelector('.dshAccountMenuCredits')?.textContent, 'planUnconfigured')

    // Standard tenants keep showing the tenant name and remaining credits.
    accountState = {
      connected: true,
      connectionKey: 'tenant-b',
      user: { id: 'u1', username: 'bella', display_name: 'Bella Chen' },
      tenant: { id: 't2', name: 'Acme' },
      usage: { source: 'live', quota_state: 'available', used: 0, limit: 1_000_000, remaining: 1_000_000 }
    }
    await mountAvatar('standard')
    await act(async () => avatar().closest('button').click())
    assert.equal(dom.window.document.querySelector('.dshAccountMenuIdentity small')?.textContent, 'Acme')
    assert.equal(dom.window.document.querySelector('.dshAccountMenuPlanHint'), null)
    assert.equal(dom.window.document.querySelector('.dshAccountMenuCredits')?.textContent, '1.0creditsRemaining')
  } finally { await act(async () => avatarRoot.unmount()) }

  // The composer hint is registered on the public dock seats and only shows for connected unconfigured plans.
  const seats = [], hintRoot = createRoot(dom.window.document.getElementById('root'))
  const disposeHints = registerPlanUnconfiguredHint({
    slots: {
      inject: (name, run) => run(),
      register: (definition) => { seats.push(definition); return () => {} }
    }
  })
  const mountHint = async key => {
    await act(async () => hintRoot.render(React.createElement(PlanUnconfiguredHint, { key, t })))
  }
  try {
    assert.deepEqual(seats.map(seat => [seat.name, seat.id, seat.locale]), [
      ['conversation.hero.dock', 'desktop-plan-unconfigured', 'settings.desktopEnterprise'],
      ['conversation.composer.dock', 'desktop-plan-unconfigured', 'settings.desktopEnterprise']
    ])
    accountState = { connected: true, modelsUnconfigured: true }
    await mountHint('models')
    assert.equal(dom.window.document.querySelector('.dshPlanUnconfiguredHint')?.textContent, 'planUnconfigured')
    accountState = { connected: true, usage: { models_unconfigured: true } }
    await mountHint('usage')
    assert.equal(dom.window.document.querySelector('.dshPlanUnconfiguredHint')?.textContent, 'planUnconfigured')
    accountState = { connected: true, modelsUnconfigured: false }
    await mountHint('configured')
    assert.equal(dom.window.document.querySelector('.dshPlanUnconfiguredHint'), null)
    accountState = { connected: false, modelsUnconfigured: true }
    await mountHint('signed-out')
    assert.equal(dom.window.document.querySelector('.dshPlanUnconfiguredHint'), null)
  } finally {
    disposeHints?.()
    await act(async () => hintRoot.unmount())
  }
  console.log('PASS')
} finally {
  dom.window.close()
  for (const [key, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor)
    else delete globalThis[key]
  }
}
