// Render the two upstream atoms at build time. The pre-auth renderer has no
// client module loader and must not load React, a server or an external script.
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const primitives = dirname(require.resolve('@deepseek-ai/dsh-client-ui-primitives/package.json'))
const output = new URL('../../../../.build/login-controls/', import.meta.url)
await mkdir(output, { recursive: true })
await build({
  entryPoints: [fileURLToPath(new URL('controls.jsx', import.meta.url))],
  outfile: fileURLToPath(new URL('controls.cjs', output)),
  alias: { 'login-primitives': join(primitives, 'src/client') },
  bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
  external: ['react', 'react-dom/server'], minify: true,
})
const { default: controls } = await import(new URL('controls.cjs', output))
// 三云Buddy horizontal logo: transparent-background wordmark image (no dark tile rect).
const logo = await readFile(new URL('../../../../build/bisheng-logo-horizontal.svg', import.meta.url), 'utf8')
const imageTag = logo.match(/<image\b[^>]*>/)?.[0]
if (!imageTag) throw new Error('Missing 三云Buddy horizontal logo image')
const brand = `<svg viewBox="633 664 6954 1072" fill="none" aria-hidden="true">${imageTag}</svg>`
const theme = dirname(require.resolve('@deepseek-ai/dsh-client-ui-theme/package.json'))
const css = await Promise.all(['base.css', 'design-platform.css', 'gradient-shadow-text.css'].map(name =>
  readFile(join(theme, 'src/styles', name), 'utf8')
))
css.push(await readFile(new URL('controls.css', output), 'utf8'))
const checkingGif = await readFile(new URL('../../../../build/bisheng-startup.gif', import.meta.url), 'base64')
await writeFile(new URL('markup.json', output), JSON.stringify({
  ...controls.markup, brand, checkingGif, css: css.join('\n'),
}))
