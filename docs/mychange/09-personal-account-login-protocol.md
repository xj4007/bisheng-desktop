# 09 个人账号：桌面端补齐旧登录协议注册

## 改了什么

- `packages/dsh-desktop-enterprise/desktop/login-link.ts`
  - `registerEnterpriseLoginProtocol()` 除当前 `enterpriseLoginProtocol()` 外，同时注册 `LEGACY_ENTERPRISE_LOGIN_PROTOCOLS`（`bisheng`、`bisheng-dev`）为默认协议处理器；打包与开发分支都覆盖。
  - 解析侧原本已接受这两个旧协议（`parseEnterpriseLoginLink` / `enterpriseLoginFromArgv`），本次只补齐操作系统注册。
- `test/enterprise-login-link.test.ts`
  - 新增打包版与开发版两条用例：分别断言注册 `sanyunbuddy` / `sanyunbuddy-dev` 与 `bisheng`、`bisheng-dev`。

## 为什么

用户反馈登录成功页点「返回客户端」没有反应，三云Buddy 不会自动登录。根因是服务端配置的 `launch_url` 为旧协议 `bisheng://login`，而桌面端只注册了 `sanyunbuddy` 协议；解析函数虽接受旧协议，Windows 没有对应的协议处理器，链接无法唤起应用。

## 与上游的耦合点及冲突处理

- 仅改 `packages/dsh-desktop-enterprise/` 及同 PR 的测试、mychange，不触碰底座代码。
- 沿用 `login-link.ts` 已有的 `LEGACY_ENTERPRISE_LOGIN_PROTOCOLS` 常量与 `setAsDefaultProtocolClient` 调用，不改协议解析格式或登录载荷。
- 上游更新时若重构协议注册，保留「当前协议 + 旧协议都注册」的兼容语义。

## 合并后的验证命令

```bash
node node_modules/vitest/vitest.mjs run test/enterprise-login-link.test.ts --reporter=dot
node scripts/verify-upstream-boundary.mjs
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json
git diff --check
```

同组基线：`test/enterprise-deep-link.test.ts` + `test/enterprise-desktop-runtime.test.mjs` 在 sanyun-main 与分支均为 2 failed / 68 passed（既有失败，非本次引入）；分支另加 `test/enterprise-login-link.test.ts` 2 passed。

## 已知限制

- 服务端现有 `dsh_management.launch_url` 仍保留 `bisheng://login`；桌面端注册旧协议兼容它，未改服务端默认值或数据库配置。
- 本次仅在 Windows 验证协议注册；macOS 的旧协议还要依赖 Info.plist 声明，未验证。
