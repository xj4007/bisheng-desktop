// Explicitly reviewed public files carried by the downstream product branch.
// The blob ids make this an exact allowlist. Any local edit requires a new
// review entry instead of silently weakening the upstream boundary gate.
export const PUBLIC_OVERRIDES = [
  { file: 'cordis.yml', oid: '85a037023111579a8c3f0ec80ef720ba52f5f776', reason: 'enterprise runtime composition' },
  { file: 'docs/desktop-deep-links.md', oid: '28d640560366021e4b2f1cca57eb42bc4e114392', reason: 'downstream deep-link contract' },
  { file: 'docs/desktop-product-identity.md', oid: '502f3d3479e60eca06cd6022e52fe550dbf460a4', reason: 'upstream candidate: configurable product deep-link protocol documentation' },
  { file: 'docs/enterprise-workbench-offline-install.md', oid: '6398c7ad1b65465b4817a26985b52da765b2b7ad', reason: 'enterprise workbench install guide' },
  { file: 'packages/dsh-desktop-client-ui/client.js', oid: 'e2ddeb3689f05a49f3869cc2c935468f78c42c45', reason: 'downstream client UI extension points and Office template controls' },
  { file: 'packages/dsh-desktop-workbenches/client.js', oid: 'aef4e08bb855ec12fe0d7eadc75214d039e14ceb', reason: 'downstream workbench UI integration' },
  { file: 'src/main/shell/deep-links.ts', oid: '773bac89cc2bb952c2c7098fb2d5ec77eca3d12b', reason: 'enterprise deep-link routing' },
  { file: 'src/main/shell/product-identity.ts', oid: '6f31cc9287a76fb9b42c8068fffe5ce82fdd7e47', reason: 'upstream candidate: configurable product deep-link protocol scheme' },
  { file: 'test/desktop-client-locales.test.mjs', oid: '5bc5e52caab6b0451105b42d7818a35ab6b1ed5a', reason: 'downstream client UI regression coverage' },
  { file: 'test/desktop-client-ui.test.ts', oid: 'fe02280edbf0cbff7d9ae9468d8329de784c47ac', reason: 'downstream client UI regression coverage' },
  { file: 'test/linux-packaging.test.ts', oid: '84e9034942daa945f4920827190456da33d110d8', reason: 'BISHENG Linux packaging coverage' },
  { file: 'test/packaged-layout.test.mjs', oid: 'f301cf8a809d9b2437d4f817973fcbdfc674fd6a', reason: 'BISHENG package layout coverage' },
  { file: 'test/repair-draft-ui.test.ts', oid: '4ed0e86106c1a16c4c26d19147f607bbcc3bb7a5', reason: 'downstream repair UI coverage' },
  { file: 'test/shell/deep-links.test.ts', oid: '804387cceb609ee3d3f5cbdf6afcf5a87e5275ec', reason: 'enterprise deep-link regression coverage' },
  { file: 'test/shell/product-identity.test.ts', oid: '239d896b47eb934490de93c18349626e38807ce9', reason: 'upstream candidate: product protocol scheme regression coverage' },
  { file: 'test/shell/rc4-product-boundaries.test.ts', oid: '8827179b1a8faa1604468da601160e14a6b61636', reason: 'SanyunBuddy application update feed regression coverage' },
  { file: 'test/workbench-client.test.mjs', oid: '2b5c9b6314d7846a3d9e12d648079c4f63c893e8', reason: 'downstream workbench regression coverage' },
  { file: 'test/workspace-unread-patch.test.ts', oid: 'bf6ca467dd8faa8dbb39b77e631077de87d8ada5', reason: 'downstream workspace regression coverage' }
]

export const PUBLIC_OVERRIDE_BY_FILE = new Map(PUBLIC_OVERRIDES.map(entry => [entry.file, entry]))
