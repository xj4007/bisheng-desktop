// Explicitly reviewed public files carried by the downstream product branch.
// The blob ids make this an exact allowlist. Any local edit requires a new
// review entry instead of silently weakening the upstream boundary gate.
export const PUBLIC_OVERRIDES = [
  { file: 'cordis.yml', oid: '85a037023111579a8c3f0ec80ef720ba52f5f776', reason: 'enterprise runtime composition' },
  { file: 'docs/desktop-deep-links.md', oid: '28d640560366021e4b2f1cca57eb42bc4e114392', reason: 'downstream deep-link contract' },
  { file: 'docs/desktop-product-identity.md', oid: '502f3d3479e60eca06cd6022e52fe550dbf460a4', reason: 'upstream candidate: configurable product deep-link protocol documentation' },
  { file: 'docs/enterprise-workbench-offline-install.md', oid: '6398c7ad1b65465b4817a26985b52da765b2b7ad', reason: 'enterprise workbench install guide' },
  { file: 'packages/dsh-desktop-client-ui/client.js', oid: 'caac44edf399275fe806193fdae20b9a5a9d1a57', reason: 'downstream client UI extension points and Office template controls' },
  { file: 'packages/dsh-desktop-workbenches/client.js', oid: '91d280842b7576c639062f72a7566b6cf64e3729', reason: 'downstream workbench UI integration; F009 "make my workbench" opens a conversation with the cloud workbench guide; the agent prompts use the 三云Buddy name and sanyunbuddy:// links' },
  { file: 'src/main/shell/app.ts', oid: 'c7d2c77b90c7e0a859faf9dac269914beadde60b', reason: 'BiSheng login finishes before web import and Host launch' },
  { file: 'src/main/shell/backend/backend-controller.ts', oid: '6c3cef1112bccf5657ce2c9aa8a465831e4b2ab9', reason: 'BiSheng startup can cancel Host preparation' },
  { file: 'src/main/shell/deep-links.ts', oid: '773bac89cc2bb952c2c7098fb2d5ec77eca3d12b', reason: 'enterprise deep-link routing' },
  { file: 'src/main/shell/product-entry.ts', oid: '395f861c22f77995908498b53acff58945a00a90', reason: 'BiSheng product still starts in Safe Mode' },
  { file: 'src/main/shell/product-identity.ts', oid: '6f31cc9287a76fb9b42c8068fffe5ce82fdd7e47', reason: 'upstream candidate: configurable product deep-link protocol scheme' },
  { file: 'src/main/shell/product-runtime.ts', oid: 'e58fedbd52eff3938a08db6e845a82045a27176e', reason: 'BiSheng login gate waits before Host launch' },
  { file: 'test/desktop-client-locales.test.mjs', oid: '5cf4444a04f0d486e3a1f3526d53cd83cf2a4bf5', reason: 'downstream client UI regression coverage' },
  { file: 'test/desktop-client-ui.test.ts', oid: 'a9561395fa6e2fb1bd30704b969e9b9935a164a2', reason: 'downstream client UI regression coverage' },
  { file: 'test/linux-packaging.test.ts', oid: '84e9034942daa945f4920827190456da33d110d8', reason: 'BISHENG Linux packaging coverage' },
  { file: 'test/packaged-layout.test.mjs', oid: 'f301cf8a809d9b2437d4f817973fcbdfc674fd6a', reason: 'BISHENG package layout coverage' },
  { file: 'test/profile/legacy-model-list.test.ts', oid: '1dd7ad03ad1c413b676f6bebde38adb01d808c70', reason: 'BiSheng startup still restores models after profile copy' },
  { file: 'test/release-ci-scheduling.test.mjs', oid: '044aa18f12a8b59950af6e82c2c3ab4cc760465e', reason: '三云Buddy release names (sanyun-main 01/02 branding) and no pull-request release trigger' },
  { file: 'test/repair-draft-ui.test.ts', oid: 'e988a781e16c280749fac1454bc78d964bcf1442', reason: 'downstream repair UI coverage' },
  { file: 'test/shell/deep-links.test.ts', oid: '804387cceb609ee3d3f5cbdf6afcf5a87e5275ec', reason: 'enterprise deep-link regression coverage' },
  { file: 'test/shell/product-access-startup.test.ts', oid: '58115453c57a86dd2e62f51cd1aae94102938bc1', reason: 'BiSheng login waits before import and Host launch' },
  { file: 'test/shell/product-entry.test.ts', oid: '6a896b316431c6bd658f9e069ef18987cf637bb5', reason: 'BiSheng product still starts in Safe Mode' },
  { file: 'test/shell/product-identity.test.ts', oid: '239d896b47eb934490de93c18349626e38807ce9', reason: 'upstream candidate: product protocol scheme regression coverage' },
  { file: 'test/shell/product-runtime-backend.test.ts', oid: '7ecb4adc8733734dce41ee3dfd31d664d4de5456', reason: 'BiSheng startup can cancel Host preparation' },
  { file: 'test/shell/product-runtime.test.ts', oid: '458f6efbd8fc13d2310b13ae21f6205d4884b01b', reason: 'BiSheng login gate waits before Host launch' },
  { file: 'test/shell/quit-integration.test.ts', oid: '238ac1320097053e4f8f7c85d6a4e82cb483d606', reason: 'BiSheng startup quit stays separate from normal quit' },
  { file: 'test/shell/rc4-product-boundaries.test.ts', oid: 'e4b684fb76464ebe29e563c7c51aa10576c266ee', reason: 'BISHENG application update feed regression coverage' },
  { file: 'test/shell/renderer-boot-failure.test.ts', oid: '1cf3ed13943536c5f57aee7d032517501a374604', reason: 'BiSheng quit does not report a startup failure' },
  { file: 'test/shell/startup-quit-continuation.test.ts', oid: '5e60c05f274ba0597cf54bb640a079ef2829ee6d', reason: 'BiSheng startup quit waits for the active write' },
  { file: 'test/shell/web-import-offer.test.ts', oid: '94abef0bdf44bc3c3d109edda3473862f7cd5cfe', reason: 'BiSheng import still happens after login and before profile copy' },
  { file: 'test/workbench-client.test.mjs', oid: 'b41085a17f544abafbd85328608ecb03c4c17621', reason: 'downstream workbench regression coverage, incl. the F009 make-my-workbench entry and the rebranded agent prompts' },
  { file: 'test/workspace-unread-patch.test.ts', oid: 'd93bb959f1673f687a920e2d9ded919700805d04', reason: 'downstream workspace regression coverage' }
]

export const PUBLIC_OVERRIDE_BY_FILE = new Map(PUBLIC_OVERRIDES.map(entry => [entry.file, entry]))
