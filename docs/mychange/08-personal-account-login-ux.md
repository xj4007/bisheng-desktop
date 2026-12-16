# 08 个人账号：登录区平台地址只读（桌面端）

## 改了什么

- `packages/dsh-desktop-enterprise/client.js`
  - 删除 localStorage 平台地址记忆：`LAST_BASE_KEY`、`readLastBase()`、`rememberBase()`、`defaultApplied`。
  - 「账号与用量」未登录界面的平台地址输入框改为 `readOnly`，删除 `onChange`，地址只能来自企业服务返回的 `state.base` / `state.defaultBase`（部署方通过 `defaultBase` 配置或 `DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE` 提供）。
  - `platformHelp` 中英文文案改为提示平台地址由管理员配置、客户端不可修改。
- `test/enterprise-insecure-confirm-view.test.mjs`、`test/enterprise-package.test.ts`
  - 更新帮助文案断言，改为断言地址输入框只读、地址来自部署配置，并断言不再使用 `dshDesktopEnterprise.lastBase`。

## 为什么

用户要求「账号与用量」的平台地址固定为部署方配置的地址，桌面端不能修改。旧实现把平台地址存在 localStorage 并允许用户编辑，绕过了运营配置，也让地址可被本机任意改写。

## 与上游的耦合点及冲突处理

- 仅改 `packages/dsh-desktop-enterprise/` 及同 PR 的测试、mychange，不触碰底座代码。
- 部署配置通道沿用 `index.js` 的 `defaultBaseConfig(config)` 与 `/api/enterprise.state` 的 `defaultBase`，没有新增配置协议。
- 上游更新时若修改该文件的平台地址渲染/状态管理，保留「部署配置唯一来源、输入只读」语义并适配新接口。

## 合并后的验证命令

```bash
node node_modules/vitest/vitest.mjs run test/enterprise-insecure-confirm-view.test.mjs test/enterprise-package.test.ts test/enterprise-contract.test.ts --reporter=dot
node scripts/verify-upstream-boundary.mjs
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json
git diff --check
```

## 已知限制

- `defaultBase` 未配置时平台地址为空，相关登录按钮保持禁用；本轮未新增桌面端地址设置入口。
- 未做真实桌面客户端的手工 E2E；验证以组件测试、契约测试和 typecheck 为准。
