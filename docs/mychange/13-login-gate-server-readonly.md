# 13 启动登录门禁：平台地址只读并取部署配置（桌面端）

## 改了什么

在 `08-personal-account-login-ux.md`（「账号与用量」面板平台地址只读）的基础上，把上游新引入的**启动登录门禁页**（`login-gate://` 覆盖层）也按同一规则收敛：平台地址只能来自部署方配置（`DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE`），用户不可修改。

- `packages/dsh-desktop-enterprise/desktop/login-controls/controls.jsx`
  - `#server` `<Input>` 增加 `readOnly`（保留可聚焦以便复制与读屏）。
  - 在 `#server` 下方新增 `<p id="serverHint">` 提示位。
- `packages/dsh-desktop-enterprise/desktop/login-gate-page.ts`
  - 删除 `dirty` 标记与 `#server` 的 `oninput` 监听；`window.__setGateState` 每次渲染都把 `currentBase` 同步为 `s.base || ''` 并回填到 `#server.value`，强制 `readOnly = true`。
  - 提交动作（浏览器登录 `login`、密码登录 `passwordLogin`、刷新验证码 `captchaRefresh`）一律使用闭包变量 `currentBase`（来自 `s.base`），点击时同时还原 `#server.value = currentBase`，即使脚本篡改 DOM `value` 也无法改变发往主进程的地址。
  - 未取到地址（`!currentBase`）时禁用 `login`、`passwordLogin`、`captchaRefresh`；`#serverHint` 显示「未配置平台地址（DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE），请联系管理员配置后再登录」并以 `--dsw-alias-state-error-primary` 标红；已配置时显示「地址由管理员在部署配置中指定，不可修改」（英文同步）。
  - 私网 HTTP 信任确认（`httpConfirmation` / `confirmHttp` / `dismissHttp`）逻辑保持不变。
- `packages/dsh-desktop-enterprise/desktop/login-gate-controller.ts`
  - `passwordBridge` 选项新增可选 `defaultBase?: string`；构造函数以 `this.base = passwordBridge.defaultBase` 初始化，后续 `publish()` 的 `base: this.base ?? state.base` 自动带出部署地址。上游 `action()` 的行为契约（包括深链/回跳 `setBase`、HTTP 确认与密码提交流程）保持不变。
- `packages/dsh-desktop-enterprise/desktop/runtime.ts`
  - 新增 `configuredDefaultBase()`：读取 `process.env.DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE` 并用 `normalizeEnterpriseServerUrl(..., { allowInsecurePrivateHttp: true })` 规范化（与 `index.js` `defaultBaseConfig` 一致），非法值忽略；在 `attachWindow` 创建 `LoginGateController` 时传入 `defaultBase`。
- 测试
  - `test/enterprise-login-gate-view.test.ts`：将「输入自定义地址」断言改为「`#server` 只读、跟随 `s.base`、DOM 篡改不改提交地址、未配置时禁用登录并提示」；密码登录键盘焦点断言补上已配置的 `base`；新增中英双语「未配置地址禁用登录 / 配置后恢复可用」用例。
  - `test/enterprise-login-gate-runtime.test.ts`（真实 Electron 渲染进程）：初始断言改为 `readOnly: true` 且未配置地址时禁用登录；配置 `base` 后点击登录验证发送的是状态 `base` 而非篡改的 DOM 值。
  - `test/enterprise-desktop-ui-runtime.test.mjs`、`test/enterprise-login-import-success-runtime.test.ts`（真实 Electron 端到端）：在 mock 平台启动拿到动态端口 `origin` 后先写入 `process.env.DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE = origin` 再启动应用入口，登录门禁改为等待预填 `origin` 并校验 `readOnly` 后直接点击登录，不再向 `#server` 写值（保留原私网 HTTP 信任确认弹窗断言）。

## 为什么

上游 `942084e9` 引入的新启动登录门禁允许用户在输入框中任意编辑企业服务地址，绕过了二开 08「平台地址固定为部署方配置、客户端不可修改」的约束。用户明确要求启动登录门禁也采用同一规则（方案 A）：地址只读、取 `defaultBase`，未配置时禁用登录并提示联系管理员；私网 HTTP 确认保留；只推 `sanyun-main`。

## 与上游的耦合点及冲突处理

- 上游登录门禁相关文件：`login-gate-page.ts`、`login-gate-controller.ts`、`login-controls/controls.jsx` 以及上述登录测试。以后合并上游时：
  - 保留 `#server` 的 `readOnly` 与无 `oninput`/`dirty` 状态；
  - 保留提交时从 `currentBase`（状态 `s.base`）取值而非读取 `#server.value`；
  - 保留无 `currentBase` 时禁用 `login` / `passwordLogin` / `captchaRefresh` 及 `#serverHint` 提示；
  - 上游若新增 `LoginGateController` 构造选项或测试夹具参数，把 `defaultBase` 一起带上即可。
- `login-gate-view.ts` 的 `parseAction` 参数白名单（`login`/`captcha` 带 `base`、`passwordLogin` 带 `submissionId`+`base`）完全未改，URL 协议契约零变更。
- 不改底座（`src/main/`、`src/preload/`、`patches/` 等均未触碰），全部改动位于 `packages/dsh-desktop-enterprise/`、`test/`、`docs/mychange/`。

## 合并后的验证

```bash
npm run login:prepare
node node_modules/vitest/vitest.mjs run \
  test/enterprise-login-gate-view.test.ts \
  test/enterprise-login-gate-controller.test.ts \
  test/enterprise-login-gate-runtime.test.ts
# 已实测：3 files passed, 80 tests passed（含真实 Electron 渲染进程）

node node_modules/vitest/vitest.mjs run \
  test/enterprise-login-import-success-runtime.test.ts \
  test/enterprise-desktop-ui-runtime.test.mjs
npm run typecheck
npm run build
npm run verify:boundary
```

## 已知限制

- 启动登录门禁运行在 Electron **主进程**，只读取环境变量 `DSH_DESKTOP_ENTERPRISE_DEFAULT_BASE`；写在 Profile `cordis.patch.yml` 里 `dsh-desktop-enterprise` 插件的 `config.defaultBase` 仅在 Host 插件子进程生效，不会自动传入主进程门禁。部署方若同时使用两处，需确保环境变量已注入桌面主进程（或两者一致）。
- `defaultBase` 未配置或格式非法时，门禁按设计保持只读空值并禁用登录，不提供界面内兜底输入。
