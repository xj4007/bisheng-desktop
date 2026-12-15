# 07 个人账号：套餐未配置提示（桌面端）

## 改了什么

### 契约层

- `packages/dsh-desktop-enterprise/contract.js` / `contract.d.ts`
  - `identity()` 在租户对象上放行合法值 `tenant_type`（`personal` / `standard`），其余字段和校验保持不变。
  - 新增 `parseModelsResponseLenient(value)`，返回 `{ models, modelsUnconfigured }`；`parseModelsLenient` 复用它的 `models`，空列表时仍返回 `[]`。
  - `parseUsage` 与 `parseUsageLenient` 保留布尔型 `quota_unconfigured` / `models_unconfigured`（严格解析读顶层，宽松解析兼容包在 `data` 里的情况），旧响应没有这两个字段时输出形状不变。
- `packages/dsh-desktop-enterprise/index.js`
  - 本地会话的 `fetchSessionData` 改用 `parseModelsResponseLenient`，并把 `modelsUnconfigured` 带入 `refreshSessionState` / `completeSessionLogin` 写入的账户状态。
- `packages/dsh-desktop-enterprise/desktop/enterprise-service.ts`
  - `EnterprisePublicUsage` 增加 `quota_unconfigured` / `models_unconfigured`；公开状态增加 `modelsUnconfigured`。
  - 模型目录刷新使用新解析器；断开、清空、重新登录等清理点重置 `modelsUnconfigured`。
  - `snapshot()` 仅在 `connected` / `refreshing` 阶段上报 `modelsUnconfigured`；`publicIdentity()` 透传 `tenant_type`，`publicStateSignature()` 纳入新字段。
- `packages/dsh-desktop-enterprise/desktop/secure-credential-vault.ts`
  - 凭据中的租户身份保留 `tenant_type`，避免重启恢复后丢失个人版身份。

### 界面层

- `packages/dsh-desktop-enterprise/client.js`
  - 中英文文案新增 `personalPlan`、`planUnconfigured`（`ctx.locale.register(NS, { zh, en })` 同一批）。
  - 「账号与用量」：`usageText()` 在 `quota_unconfigured` 为真时显示「套餐尚未配置，请联系管理员」；模型列表为空且 `modelsUnconfigured` 为真时显示同一提示，否则仍显示原有 `noModels` 文案。
  - 左下角账号菜单：`identityText` 在个人租户显示「个人版」，其它租户仍显示租户名；额度未配置时不显示「剩余积分 0」，改为显示未配置提示。
  - 新增 `dshAccountMenuCredits .dshAccountMenuPlanHint` 样式（仅使用现有语义 token）。
  - 对话 composer：通过公开 slot `conversation.hero.dock` / `conversation.composer.dock` 注册 `PlanUnconfiguredHint`，仅在已连接且 `modelsUnconfigured` / `usage.models_unconfigured` 为真时显示同一条 `planUnconfigured` 提示；不拦截输入，样式只使用 `--dsw-alias-*` 语义 token。

## 为什么

个人租户在后端 fail-closed（没有额度规则或模型可见性行）时会返回 0 积分和空模型列表。桌面端原先只显示「剩余积分 0」和「暂无可用模型，请联系管理员授权」，用户无法判断是套餐没配置还是权限不足。本改动把后端的 `quota_unconfigured` / `models_unconfigured` / `tenant_type` 透传到账号菜单、「账号与用量」和身份展示，并给出明确的未配置提示。

## 与上游的耦合点及冲突处理

- 所有改动都在 `packages/dsh-desktop-enterprise/` 与同 PR 新增的测试、`docs/mychange/`，不触碰底座 `src/main`、`src/preload`、`src/host`、`patches/` 与公共插件。
- 新字段全部可选：旧服务端不返回 `tenant_type` 或两个未配置布尔时，桌面端行为与原来一致；`/dsh/me/profile` 只在个人租户 fail-closed 时返回 `tenant_type`，契约与桌面都按可选处理。
- 上游更新时，解析器、服务公开状态和界面分别位于 `contract.js`、`desktop/enterprise-service.ts`、`client.js` 的现有二开边界内，冲突时保留本改动语义并适配上游接口。

## 合并后的验证命令

```bash
npm run verify:boundary
npm run typecheck
npm test -- test/enterprise-contract.test.ts test/enterprise-package.test.ts test/enterprise-insecure-confirm-view.test.mjs test/enterprise-settings-launcher-smoke.mjs test/enterprise-v131-enterprise-profile.test.ts
git diff --check
```

## 已知限制

- 对话输入区通过公开 dock slot 挂一条未配置提示，不替代上游模型选择器自身；无上游模型选择器时仍沿用其空态。
- 未在真实桌面应用里对个人租户做端到端手工验收；验证以契约、smoke 和视图测试为准。
- 未改动的 `noModels` 通用文案仍会在非个人账号场景出现。
