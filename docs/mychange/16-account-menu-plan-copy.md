# 16 账号菜单：个人版套餐与「未配置」提示文案（桌面端）

## 改了什么

- `packages/dsh-desktop-enterprise/client.js`
  - `DESKTOP_SETTINGS_COPY.zh` 补上 `personalPlan: zh.personalPlan`、`planUnconfigured: zh.planUnconfigured`。
  - `DESKTOP_SETTINGS_COPY.en` 补上 `personalPlan: en.personalPlan`、`planUnconfigured: en.planUnconfigured`。
  - 文案来源仍是外层同一份中/英文字典（`个人版` / `Personal plan`、`套餐尚未配置，请联系管理员` / `Plan not configured. Contact your administrator.`），不新增平行文案、不改现有其他命名空间。
- `test/enterprise-client-bridge.test.mjs`
  - 新增中/英两个用例：`enterprise: settings copy` 初始化后，以 `tenant_type: 'personal'` 且 `usage.quota_unconfigured: true` 的账号快照渲染 `desktop-account-menu`，点开账号菜单，断言同时出现本地化的套餐名与「未配置」提示原文（而不是 `personalPlan` / `planUnconfigured` 键名）。

## 为什么

桌面端登录实测中，个人账号点击右上角头像展开账号菜单，用户名下方直接显示原始键名 `personalPlan`、`planUnconfigured`，没有显示中文/英文文案。

原因是 `AccountLauncher` 的翻译函数由 `desktop.settings` 命名空间绑定（`ctx.locale.bind('desktop.settings')`），但 `DESKTOP_SETTINGS_COPY` 的两个语言块漏了这两个 key；它们只存在于外层主字典。修复前新增用例的输出为 `小风 personalPlan planUnconfigured …`，修复后断言通过。

## 与上游的耦合点及冲突处理

- 仅改企业包 `client.js` 的 `DESKTOP_SETTINGS_COPY` 与同 PR 测试，不碰底座。
- `personalPlan` 与 `planUnconfigured` 在文件中存在两层使用：
  - 外层 `zh` / `en` 字典供主界面（如「账号与用量」面板、未配置提示）使用；
  - `desktop.settings` 字典供统一设置/账号菜单插槽内组件使用（`AccountLauncher` 的套餐标签与提示、`PlanUnconfiguredHint`）。
  以后合并上游时两处都要保留；只改其中一处会在对应界面重新出现键名或回退原文。
- 上游若新增个人账号相关文案 key，要同时补进外层字典与 `DESKTOP_SETTINGS_COPY`（或改为共享同一字典），并保持 `enterprise-client-bridge.test.mjs` 的菜单文案断言。

## 合并后的验证

```bash
node node_modules/vitest/vitest.mjs run \
  test/enterprise-client-bridge.test.mjs \
  test/enterprise-package.test.ts \
  test/enterprise-login-gate-view.test.ts \
  test/enterprise-login-gate-controller.test.ts \
  test/enterprise-login-gate-runtime.test.ts
# 已实测：5 files passed, 123 tests passed（enterprise-client-bridge 共 25 个用例，含新增 en/zh 2 个）

node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json   # 退出码 0
node scripts/verify-upstream-boundary.mjs                              # 481 个文件边界检查通过
git diff --check
```

## 已知限制

- 只修复了 `desktop.settings` 命名空间内漏掉的两个已有 key；若上游/二开以后在 `AccountLauncher` 或 `PlanUnconfiguredHint` 新增其他 `t(...)` key，仍需同步补齐 `DESKTOP_SETTINGS_COPY`，目前没有自动校验两层字典键集合一致的机制。
- 验证以组件渲染测试（jsdom）与真实 Electron 登录门禁夹具为准，未重复打包安装包做手工点击验收。
