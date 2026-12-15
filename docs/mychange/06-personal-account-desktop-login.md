# 06 · 个人账号桌面端登录入口与文案中性化

## 改了什么

| 层 | 文件 | 改动 |
| --- | --- | --- |
| 桌面端企业插件客户端 | `packages/dsh-desktop-enterprise/client.js` | 登录、账号设置、市场文案去掉“企业”表述（中英文同步）；新增 `register` 文案 key 与「没有账号？注册」外链（`platformRegisterUrl`，指向去尾斜杠后的 `${base}/`，且仅在平台 `enable_registration` 与 `personal_account_enabled` 均为 `true` 时显示）；`refreshState` 在无本地记录时用 `/api/enterprise.state` 返回的 `defaultBase` 预填平台地址且不自动持久化；左下角账号菜单小字显示当前身份（`tenant.name`，缺失回落「账号」）；`seat_not_assigned` / `seat_revoked` / `seat_limit_reached` 改为中性登录失效提示 |
| 桌面端企业插件客户端 | `packages/dsh-desktop-enterprise/work-ui-client.js` | 聊天页登录状态与技能分组文案中性化（`key` 不变） |
| 桌面端企业插件客户端 | `packages/dsh-desktop-enterprise/workbench-collection-client.js` | 工作台集合空态、登录态、来源标签文案中性化（`key` 不变） |
| 错误文案 | `packages/dsh-desktop-enterprise/error-copy.js` | 遗留席位错误映射保留，展示文案改中性；网络/Vault 错误文案同步去“企业” |
| 模型适配 | `packages/dsh-desktop-enterprise/openai.js` | 本地聊天失败的展示文案去“企业”；内部 key、`CHAT_PLATFORM_CODES` 与遗留映射保持兼容 |
| 插件市场 | `packages/dsh-desktop-enterprise/product-name.js` | 桌面授权服务不可用提示改用平台中性表述 |
| 企业插件入口 | `packages/dsh-desktop-enterprise/index.js`、`index.d.ts`、`contract.js` | 新增 `defaultBase` 插件配置（回退环境变量 `DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE`），经 `normalizeEnterpriseServerUrl` 校验后由 `/api/enterprise.state` 返回；未配置或无有效值时字段不出现。新增本地路由 `/api/enterprise.registration`：在桌面 Node 侧请求平台 `${base}/api/v1/env`，仅当 `enable_registration === true` 且 `personal_account_enabled === true` 时返回 `{ registrationAvailable: true }`；字段缺失、非 2xx、非 JSON、网络失败或超时一律返回 `false`（fail closed），非法地址在发起请求前以 400 拒绝 |
| 测试 | `test/enterprise-*.test.mjs`、`test/enterprise-package.test.ts`、`test/enterprise-contract.test.ts`、`test/enterprise-settings-launcher-smoke.mjs` | 同步旧文案断言；新增默认地址预填、注册外链、账号区身份、`A3` 中性文案、state `defaultBase` 与注册门禁行为用例（双开关开启/关闭、字段缺失、请求失败/非 2xx/非 JSON、非法地址拒绝发请求、平台地址变化与默认地址预填后重新检查） |

## 为什么

《三云Buddy 个人账号：桌面端登录整改 + C/D/E 初始化》计划 PR-A：桌面端面向个人账号用户时不应再出现“登录企业账号 / 企业平台 / 企业设置”等企业化表述；登录前需要预填可配置的默认平台地址，并提供没有账号时的注册入口；左下角账号区要展示当前登录身份；历史席位错误码改为中性提示，同时保留旧错误码映射避免破坏兼容。

## 与上游的耦合点

- 改动都在 `packages/dsh-desktop-enterprise/`（下游独占、门禁白名单内），未改 `src/main/`、`src/preload/`、`src/host/`、`patches/` 及公共插件核心。`test/enterprise-*.test.*`、`test/enterprise-settings-launcher-smoke.mjs` 与 `docs/mychange/` 同在门禁白名单内。无新增上游文件或 `PUBLIC_OVERRIDE` blob oid 变更。
- 桌面/Web 当前的产品补丁插入 `dsh-desktop-enterprise` 时都不带 `config`；默认地址通过 profile patch 的按 id 配置覆盖（`- id: dsh-desktop-enterprise config: { defaultBase: ... }`）或环境变量 `DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE` 提供。上游 loader `applyPatches` 的按 id `config` 覆盖语义若变化需复核；未配置时不返回 `defaultBase`，客户端沿用本地记录或空输入框。
- `/api/enterprise.state` 是插件本地路由；`state.tenant` 只有 `{ id, name }`，“个人版/企业版”类型待后端补 `DshTenantDisplay`、桌面 `identity()` 放行后再接入，本 PR 以租户名称显示身份。
- 平台没有 `/register` 独立路由，注册是登录页内联切换（`login.tsx:378-386`），因此外链指向平台根地址 `${base}/`；平台后续若增加独立注册路由，可只调整 `platformRegisterUrl`。
- 注册入口门禁在桌面 Node 侧读取平台 `/api/v1/env`（`contract.js` 的 `API_PATHS.env`），避免渲染进程跨源请求被 CORS 拦截；`/api/enterprise.registration` 只接受经 `normalizeEnterpriseServerUrl` 校验的 http(s) 地址，复用 `inspectUrlOptions()` 的部署地址规则（支持子路径与私有 HTTP）。登录态变化、平台地址变化或默认地址预填后会重新查询；请求被取消或失败时链接保持隐藏，不沿用旧结果。
- 文案继续走 `ctx.locale.register(NS, { zh, en })` 与 `ctx.locale.bind(NS)`，中英文同批，不引入组件内内联 copy 对象；市场 tab 标签改为“插件市场 / Plugin market”，旧断言已同步。

## 合并后的验证

```bash
node --check packages/dsh-desktop-enterprise/client.js
node --check packages/dsh-desktop-enterprise/index.js
node --check packages/dsh-desktop-enterprise/error-copy.js
node --check packages/dsh-desktop-enterprise/openai.js
node --check packages/dsh-desktop-enterprise/work-ui-client.js
node --check packages/dsh-desktop-enterprise/workbench-collection-client.js
node --check packages/dsh-desktop-enterprise/product-name.js
npm run verify:boundary
npm test -- test/enterprise-seat-error-view.test.mjs test/enterprise-insecure-confirm-view.test.mjs test/enterprise-market-view.test.mjs test/enterprise-market-client.test.mjs test/enterprise-market.test.ts test/enterprise-package.test.ts test/enterprise-workbench-collection-view.test.mjs test/enterprise-workbench-tabs.test.mjs test/enterprise-broker-state.test.mjs test/enterprise-contract.test.ts test/enterprise-v131-enterprise-profile.test.ts
npm run typecheck
git diff --check
```

预期：语法检查、边界门禁、相关单测、类型检查和差异检查均通过。

无法在本地自动验证：真实桌面客户端（Electron 外壳 + 本地企业后端）下的登录流程与视觉；真实平台注册页跳转效果；租户名称/个人版身份在账号区的完整展示与点击路径。需要在符合条件的 Windows 桌面上手工验收。

## 已知限制

- 账号区“当前身份”目前只显示 `tenant.name`（缺失回落「账号」），没有“个人版/企业版”类型标签；等后端 `DshTenantDisplay` 与桌面 `identity()` 字段放行后再补齐。
- 默认平台地址需由部署方通过插件配置或环境变量提供，默认桌面/Web 构建补丁未写入具体环境值（避免写死部署地址）；未配置时登录页保持空地址或本地记忆地址。
- 注册外链在平台地址为空或不是合法 http(s) 地址时不显示；外链回到平台登录页后需用户在页面内切换到注册表单。
- 注册链接还要求平台 `/api/v1/env` 同时返回 `enable_registration: true` 与 `personal_account_enabled: true`；后端未升级或关闭个人账号开关时保持与 PR-A 之前一致的隐藏行为。平台地址必须能被桌面 Node 进程访问（与登录和接口请求同一可达性要求）。
- 只更新了本仓库相关企业插件测试中的文案断言；桌面端整机端到端 UI 测试依赖真实 Electron 产物与后端环境，本次未运行完整安装包验收。
