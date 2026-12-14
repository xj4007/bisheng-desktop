// Explicitly reviewed public files carried by the downstream product branch.
// The blob ids make this an exact allowlist. Any local edit requires a new
// review entry instead of silently weakening the upstream boundary gate.
export const PUBLIC_OVERRIDES = [
  { file: 'cordis.yml', oid: '85a037023111579a8c3f0ec80ef720ba52f5f776', reason: 'enterprise runtime composition' },
  { file: 'docs/desktop-deep-links.md', oid: '28d640560366021e4b2f1cca57eb42bc4e114392', reason: 'downstream deep-link contract' },
  { file: 'docs/desktop-product-identity.md', oid: '502f3d3479e60eca06cd6022e52fe550dbf460a4', reason: 'upstream candidate: configurable product deep-link protocol documentation' },
  { file: 'docs/enterprise-workbench-offline-install.md', oid: '6398c7ad1b65465b4817a26985b52da765b2b7ad', reason: 'enterprise workbench install guide' },
  { file: 'packages/dsh-desktop-client-ui/client.js', oid: 'e4eb7f1358c8c6a72f6abeeb4cc5448a2160e86b', reason: 'downstream client UI extension points and Office template controls' },
  { file: 'packages/dsh-desktop-workbenches/client.js', oid: '4187cd7f45439daa1c161df8ab919cc2911eb5f8', reason: 'downstream workbench UI integration' },
  { file: 'src/main/shell/deep-links.ts', oid: '773bac89cc2bb952c2c7098fb2d5ec77eca3d12b', reason: 'enterprise deep-link routing' },
  { file: 'src/main/shell/product-identity.ts', oid: '6f31cc9287a76fb9b42c8068fffe5ce82fdd7e47', reason: 'upstream candidate: configurable product deep-link protocol scheme' },
  { file: 'test/desktop-client-locales.test.mjs', oid: 'dda9558999e3eca99c05a6bd8a67e655985b1e68', reason: 'downstream client UI regression coverage' },
  { file: 'test/desktop-client-ui.test.ts', oid: '51f8c06062ab9c506330866a8da90e554364ed93', reason: 'downstream client UI regression coverage' },
  { file: 'test/linux-packaging.test.ts', oid: '84e9034942daa945f4920827190456da33d110d8', reason: 'BISHENG Linux packaging coverage' },
  { file: 'test/packaged-layout.test.mjs', oid: 'f301cf8a809d9b2437d4f817973fcbdfc674fd6a', reason: 'BISHENG package layout coverage' },
  { file: 'test/release-ci-scheduling.test.mjs', oid: '34d617e312dcd1dadb50c099e704a6ecc672cf67', reason: 'release names and no pull-request release trigger' },
  { file: 'test/repair-draft-ui.test.ts', oid: 'f7e65084db3d286adf4321d0f6d31b331e5365e6', reason: 'downstream repair UI coverage' },
  { file: 'test/shell/deep-links.test.ts', oid: '804387cceb609ee3d3f5cbdf6afcf5a87e5275ec', reason: 'enterprise deep-link regression coverage' },
  { file: 'test/shell/product-identity.test.ts', oid: '239d896b47eb934490de93c18349626e38807ce9', reason: 'upstream candidate: product protocol scheme regression coverage' },
  { file: 'test/shell/rc4-product-boundaries.test.ts', oid: 'af554ebbfea30a8ab64b095dafdedd2e8029ab2a', reason: 'SanyunBuddy application update feed regression coverage' },
  { file: 'test/workbench-client.test.mjs', oid: '8d42e90457f70a1995ab7f43e07be8879d38f72d', reason: 'downstream workbench regression coverage' },
  { file: 'test/workspace-unread-patch.test.ts', oid: 'd93bb959f1673f687a920e2d9ded919700805d04', reason: 'downstream workspace regression coverage' }
]

export const PUBLIC_OVERRIDE_BY_FILE = new Map(PUBLIC_OVERRIDES.map(entry => [entry.file, entry]))
