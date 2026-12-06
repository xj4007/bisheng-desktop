import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const html = readFileSync(new URL('../../build/web-import.html', import.meta.url), 'utf8')

function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return html.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
}

describe('web import standalone page', () => {
  it('keeps the action buttons in a fixed footer outside the scrollable content', () => {
    const content = html.match(/<section class="content">([\s\S]*?)\n      <footer class="actions">/)?.[1] ?? ''
    expect(content).not.toBe('')
    expect(content).not.toContain('id="skip"')
    expect(content).not.toContain('id="import"')
    expect(html).toMatch(/<\/section>\s*<footer class="actions">/)
    expect(rule('.actions')).toContain('flex-shrink: 0')
  })

  it('bounds the card to the viewport and scrolls only the content area', () => {
    expect(rule('.shell')).toContain('max-height: 100%')
    expect(rule('.content')).toContain('overflow-y: auto')
    expect(rule('.content')).toContain('min-height: 0')
    expect(rule('body')).toContain('height: 100%')
  })
})
