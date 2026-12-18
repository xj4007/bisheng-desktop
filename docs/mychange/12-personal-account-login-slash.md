# 12 个人账号：兼容系统处理后的登录深链尾斜杠

## 改了什么

- `packages/dsh-desktop-enterprise/deep-link.js`
  - `parseEnterpriseLoginDeepLink` 将 pathname 为 `/` 与空字符串视为同一固定入口 `login`；其他路径（如 `/path`）、重复/未知参数、非法票据仍拒绝。
- `test/enterprise-deep-link.test.ts`
  - 新增 Windows 协议处理添加尾斜杠（`sanyunbuddy://login/?server=...&identity_ticket=...`）的回归用例。

## 为什么

Windows 通过 `sanyunbuddy://login?...` 启动应用时，注册表处理器传给 `三云Buddy.exe` 的参数被规范化成 `sanyunbuddy://login/?server=...`。修复前的解析器只接受空 pathname，于是 `enterpriseLoginFromArgv` 返回 null，主进程不派发 `onLoginLink`，表现为浏览器成功页点「返回客户端」无任何反应。此修复只放宽固定入口的尾斜杠，不改变票据校验和深链回执逻辑。

## 与上游的耦合点及冲突处理

- 只改企业插件与测试、mychange；不依赖新的 Electron/系统能力，不改 `src/main/` 等底座。
- 与 `10-personal-account-login-deeplink.md` 的协议白名单、`11-personal-account-login-return-ticket.md` 的票据字段叠加生效；上游若重写深链路由/解析，需保留空 path 与 `/` 两种等价形式。

## 合并后的验证命令

```bash
node node_modules/vitest/vitest.mjs run test/enterprise-deep-link.test.ts test/enterprise-contract.test.ts test/enterprise-insecure-confirm-view.test.mjs --reporter=dot
node scripts/verify-upstream-boundary.mjs
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json
git diff --check
```

## 已知限制

- 只验证 `login` 固定入口的空 pathname 与 `/`；非 `login` host 或其它路径继续拒绝。
- 真实 Windows 系统协议经浏览器/SHELL 规范化仍由本地重装后手工端到端验收覆盖；自动化测试仅覆盖 Node URL 解析与解析后的事件链路。
